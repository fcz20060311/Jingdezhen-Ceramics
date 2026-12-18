package restful.database;

import jakarta.persistence.*;
import jakarta.servlet.ServletContextEvent;
import jakarta.servlet.ServletContextListener;
import jakarta.ws.rs.core.Response;
import java.util.HashMap;
import java.util.Map;
import java.util.function.Function;
import java.util.logging.Level;
import java.util.logging.Logger;

public class MuseumDB implements ServletContextListener {
    private static EntityManagerFactory factory;
    private static final Logger log = Logger.getLogger(MuseumDB.class.getName());

    private static synchronized EntityManagerFactory connect() {
        if (factory == null) {
            Map<String, String> settings = new HashMap<>();
            for (String key : new String[]{"url", "user", "password"}) {
                String value = System.getenv("MUSEUM_DB_" + key.toUpperCase(java.util.Locale.ROOT));
                if (value != null && !value.isBlank()) settings.put("jakarta.persistence.jdbc." + key, value);
            }
            if (!settings.containsKey("jakarta.persistence.jdbc.user")) {
                throw new IllegalStateException("缺少 MUSEUM_DB_USER");
            }
            factory = Persistence.createEntityManagerFactory("sqlserver", settings);
        }
        return factory;
    }

    public static Response error(int status, String message) {
        return Response.status(status).entity(Map.of("message", message)).build();
    }

    public static Response run(Function<EntityManager, Object> work) {
        EntityManager em;
        try {
            em = connect().createEntityManager();
        } catch (RuntimeException e) {
            log.log(Level.WARNING, "SQL Server 连接或表结构检查失败", e);
            return error(503, "无法连接展览数据库，请检查 SQL Server、账号和初始化脚本");
        }
        EntityTransaction tx = em.getTransaction();
        try {
            tx.begin();
            Object value = work.apply(em);
            tx.commit();
            return Response.ok(value).header("Cache-Control", "no-store").build();
        } catch (EntityNotFoundException e) {
            return error(404, "记录不存在，请刷新后重试");
        } catch (IllegalArgumentException e) {
            return error(400, e.getMessage());
        } catch (RuntimeException e) {
            for (Throwable cause = e; cause != null; cause = cause.getCause()) {
                if (cause instanceof java.sql.SQLException) {
                    int code = ((java.sql.SQLException) cause).getErrorCode();
                    if (code == 2627 || code == 2601) return error(409, "编号已存在，请更换编号");
                    if (code == 547) return error(409, "分类不存在或仍有关联展品，请刷新后检查");
                }
            }
            log.log(Level.WARNING, "数据库操作失败", e);
            return error(500, "数据操作失败，请检查服务器日志");
        } finally {
            if (tx.isActive()) tx.rollback();
            em.close();
        }
    }

    @Override
    public void contextDestroyed(ServletContextEvent event) {
        if (factory != null) factory.close();
    }
}
