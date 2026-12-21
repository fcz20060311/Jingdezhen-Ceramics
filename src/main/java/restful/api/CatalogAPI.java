package restful.api;

import jakarta.persistence.EntityManager;
import jakarta.persistence.EntityNotFoundException;
import jakarta.ws.rs.Consumes;
import jakarta.ws.rs.DELETE;
import jakarta.ws.rs.GET;
import jakarta.ws.rs.POST;
import jakarta.ws.rs.PUT;
import jakarta.ws.rs.Path;
import jakarta.ws.rs.PathParam;
import jakarta.ws.rs.Produces;
import restful.database.MuseumDB;
import restful.database.Result;
import restful.entity.Catalogue;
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
    public Result<Catalogue> list() {
        return MuseumDB.run(em -> {
            Catalogue catalogue = new Catalogue();
            catalogue.setHalls(em.createQuery("from Category order by id", Category.class).getResultList());
            catalogue.setItems(em.createQuery("from Exhibit order by id", Exhibit.class).getResultList());
            return catalogue;
        });
    }

    @POST
    @Path("/halls")
    @Consumes("application/json")
    public Result<Category> createHall(Category form) {
        return saveHall(null, form);
    }

    @PUT
    @Path("/halls/{id}")
    @Consumes("application/json")
    public Result<Category> updateHall(@PathParam("id") int id, Category form) {
        return saveHall(id, form);
    }

    private Result<Category> saveHall(Integer id, Category form) {
        if (form == null) return MuseumDB.error(400, "缺少分类数据");
        return MuseumDB.run(em -> {
            Category hall = id == null ? new Category() : find(em, Category.class, id);
            hall.setName(text(form.getName(), 12, true));
            hall.setCode(text(form.getCode(), 20, true));
            hall.setMotto(text(form.getMotto(), 8, false));
            if (id == null) em.persist(hall);
            return hall;
        });
    }

    @DELETE
    @Path("/halls/{id}")
    public Result<Map<String, Integer>> deleteHall(@PathParam("id") int id) {
        Result<String> change = MuseumDB.run(em -> {
            Category hall = find(em, Category.class, id);
            long count = em.createQuery("select count(e) from Exhibit e where e.hall = :hall", Long.class)
                    .setParameter("hall", id).getSingleResult();
            if (count > 0) throw new IllegalArgumentException("请先移除分类中的展品");
            em.remove(hall);
            return hall.getImage();
        });
        return ImageAPI.afterChange(change, Map.of("id", id));
    }

    @POST
    @Path("/items")
    @Consumes("application/json")
    public Result<Exhibit> createItem(Exhibit form) {
        return saveItem(null, form);
    }

    @PUT
    @Path("/items/{id}")
    @Consumes("application/json")
    public Result<Exhibit> updateItem(@PathParam("id") int id, Exhibit form) {
        return saveItem(id, form);
    }

    private Result<Exhibit> saveItem(Integer id, Exhibit form) {
        if (form == null) return MuseumDB.error(400, "缺少展品数据");
        return MuseumDB.run(em -> {
            Exhibit item = id == null ? new Exhibit() : find(em, Exhibit.class, id);
            if (id == null) {
                if (form.getHall() == null) throw new IllegalArgumentException("缺少所属分类");
                item.setHall(find(em, Category.class, form.getHall()).getId());
            }
            item.setName(text(form.getName(), 60, true));
            item.setCode(text(form.getCode(), 20, true));
            item.setEra(text(form.getEra(), 30, false));
            item.setSize(text(form.getSize(), 40, false));
            item.setIntro(text(form.getIntro(), 4000, true));
            if (id == null) em.persist(item);
            return item;
        });
    }

    @DELETE
    @Path("/items/{id}")
    public Result<Map<String, Integer>> deleteItem(@PathParam("id") int id) {
        Result<String> change = MuseumDB.run(em -> {
            Exhibit item = find(em, Exhibit.class, id);
            em.remove(item);
            return item.getImage();
        });
        return ImageAPI.afterChange(change, Map.of("id", id));
    }
}