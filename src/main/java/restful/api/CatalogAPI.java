package restful.api;

import jakarta.persistence.EntityManager;
import jakarta.persistence.EntityNotFoundException;
import jakarta.ws.rs.*;
import jakarta.ws.rs.core.Response;
import restful.database.MuseumDB;
import restful.entity.Category;
import restful.entity.Exhibit;

import java.util.Map;

@Path("/catalog")
@Produces("application/json;charset=UTF-8")
public class CatalogAPI {
    static <T> T find(EntityManager em, Class<T> type, int id) {
        T entity = em.find(type, id);
        if (entity == null) throw new EntityNotFoundException();
        return entity;
    }

    private String text(String value, int limit, boolean required) {
        String result = value == null ? "" : value.strip();
        if (required && result.isEmpty()) throw new IllegalArgumentException("必填内容不能为空");
        if (result.length() > limit) throw new IllegalArgumentException("内容超过 " + limit + " 个字符");
        return result;
    }

    @GET
    public Response list() {
        return MuseumDB.run(em -> Map.of(
                "halls", em.createQuery("from Category order by id", Category.class).getResultList(),
                "items", em.createQuery("from Exhibit order by id", Exhibit.class).getResultList()));
    }

    @POST
    @Path("/halls")
    @Consumes("application/json")
    public Response createHall(Category form) {
        return saveHall(null, form);
    }

    @PUT
    @Path("/halls/{id}")
    @Consumes("application/json")
    public Response updateHall(@PathParam("id") int id, Category form) {
        return saveHall(id, form);
    }

    private Response saveHall(Integer id, Category form) {
        if (form == null) return MuseumDB.error(400, "缺少分类数据");
        return MuseumDB.run(em -> {
            Category hall = id == null ? new Category() : find(em, Category.class, id);
            hall.name = text(form.name, 12, true);
            hall.code = text(form.code, 20, true);
            hall.motto = text(form.motto, 8, false);
            if (id == null) em.persist(hall);
            return hall;
        });
    }

    @DELETE
    @Path("/halls/{id}")
    public Response deleteHall(@PathParam("id") int id) {
        Response change = MuseumDB.run(em -> {
            Category hall = find(em, Category.class, id);
            long count = em.createQuery("select count(e) from Exhibit e where e.hall = :hall", Long.class)
                    .setParameter("hall", id).getSingleResult();
            if (count > 0) throw new IllegalArgumentException("请先移除分类中的展品");
            em.remove(hall);
            return hall.image;
        });
        return ImageAPI.afterChange(change, Map.of("id", id));
    }

    @POST
    @Path("/items")
    @Consumes("application/json")
    public Response createItem(Exhibit form) {
        return saveItem(null, form);
    }

    @PUT
    @Path("/items/{id}")
    @Consumes("application/json")
    public Response updateItem(@PathParam("id") int id, Exhibit form) {
        return saveItem(id, form);
    }

    private Response saveItem(Integer id, Exhibit form) {
        if (form == null) return MuseumDB.error(400, "缺少展品数据");
        return MuseumDB.run(em -> {
            Exhibit item = id == null ? new Exhibit() : find(em, Exhibit.class, id);
            if (id == null) {
                if (form.hall == null) throw new IllegalArgumentException("缺少所属分类");
                item.hall = find(em, Category.class, form.hall).id;
            }
            item.name = text(form.name, 60, true);
            item.code = text(form.code, 20, true);
            item.era = text(form.era, 30, false);
            item.size = text(form.size, 40, false);
            item.intro = text(form.intro, 4000, true);
            if (id == null) em.persist(item);
            return item;
        });
    }

    @DELETE
    @Path("/items/{id}")
    public Response deleteItem(@PathParam("id") int id) {
        Response change = MuseumDB.run(em -> {
            Exhibit item = find(em, Exhibit.class, id);
            em.remove(item);
            return item.image;
        });
        return ImageAPI.afterChange(change, Map.of("id", id));
    }
}
