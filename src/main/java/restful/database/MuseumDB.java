package restful.database;

import jakarta.persistence.EntityManager;
import jakarta.persistence.EntityManagerFactory;
import jakarta.persistence.EntityNotFoundException;
import jakarta.persistence.EntityTransaction;
import jakarta.persistence.Persistence;
import jakarta.servlet.ServletContextEvent;
import jakarta.servlet.ServletContextListener;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.concurrent.TimeUnit;
import java.util.HashMap;
import java.util.Map;
import java.util.function.Function;
import java.util.logging.Level;
import java.util.logging.Logger;

public class MuseumDB implements ServletContextListener {
    private static EntityManagerFactory factory;
    private static final Logger log = Logger.getLogger(MuseumDB.class.getName());

    private static String localPassword() {
        String local = System.getenv("LOCALAPPDATA");
        String windows = System.getenv("SystemRoot");
        if (local == null || windows == null ||
                !Files.isRegularFile(Path.of(local, "JingdezhenMuseum", "app.xml"))) {
            throw new IllegalStateException("请先运行 database/Initialize-Museum.ps1 或配置 MUSEUM_DB_USER 和 MUSEUM_DB_PASSWORD");
        }
        Path shell = Path.of(windows, "System32", "WindowsPowerShell", "v1.0", "powershell.exe");
        String command = "$ErrorActionPreference='Stop';" +
                "$login=Import-Clixml -LiteralPath (Join-Path $env:LOCALAPPDATA 'JingdezhenMuseum\\app.xml');" +
                "if ($login.UserName -ne 'jdz_exhibition') {exit 1};" +
                "[Console]::OutputEncoding=[Text.Encoding]::UTF8;" +
                "[Console]::Write($login.GetNetworkCredential().Password)";
        try {
            Process process = new ProcessBuilder(shell.toString(), "-NoProfile", "-NonInteractive", "-Command", command)
                    .redirectError(ProcessBuilder.Redirect.DISCARD).start();
            try (var stream = process.getInputStream()) {
                if (!process.waitFor(10, TimeUnit.SECONDS) || process.exitValue() != 0) {
                    throw new IllegalStateException("无法读取当前 Windows 用户的展览数据库配置");
                }
                return new String(stream.readAllBytes(), StandardCharsets.UTF_8);
            } finally {
                if (process.isAlive()) process.destroyForcibly();
            }
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            throw new IllegalStateException("读取数据库配置被中断", e);
        } catch (IOException e) {
            throw new IllegalStateException("无法读取本机数据库配置", e);
        }
    }

    private static synchronized EntityManagerFactory connect() {
        if (factory == null) {
            Map<String, String> settings = new HashMap<>();
            String url = System.getenv("MUSEUM_DB_URL");
            String user = System.getenv("MUSEUM_DB_USER");
            String password = System.getenv("MUSEUM_DB_PASSWORD");
            if (url != null && !url.isBlank()) settings.put("jakarta.persistence.jdbc.url", url);
            if ((url == null || url.isBlank()) && user == null && password == null) {
                user = "jdz_exhibition";
                password = localPassword();
            }
            if (user == null || user.isBlank() || password == null || password.isEmpty()) {
                throw new IllegalStateException("请同时配置 MUSEUM_DB_USER 和 MUSEUM_DB_PASSWORD");
            }
            settings.put("jakarta.persistence.jdbc.user", user);
            settings.put("jakarta.persistence.jdbc.password", password);
            factory = Persistence.createEntityManagerFactory("sqlserver", settings);
        }
        return factory;
    }

    public static <T> Result<T> error(int status, String message) {
        return Result.error(status, message);
    }

    public static <T> Result<T> run(Function<EntityManager, T> work) {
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
            T value = work.apply(em);
            tx.commit();
            return Result.ok(value);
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