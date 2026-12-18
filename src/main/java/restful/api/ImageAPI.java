package restful.api;

import jakarta.ws.rs.*;
import jakarta.ws.rs.core.Response;
import org.jboss.resteasy.plugins.providers.multipart.InputPart;
import org.jboss.resteasy.plugins.providers.multipart.MultipartFormDataInput;
import restful.database.MuseumDB;
import restful.entity.Category;
import restful.entity.Exhibit;

import javax.imageio.ImageIO;
import javax.imageio.ImageReader;
import javax.imageio.stream.MemoryCacheImageInputStream;
import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.nio.ByteBuffer;
import java.nio.ByteOrder;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.StandardOpenOption;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.logging.Logger;

@Path("/images")
public class ImageAPI {
    private static final int LIMIT = 8 * 1024 * 1024;
    private static final String FILE_NAME = "[0-9a-f-]{36}\\.(jpg|png|webp)";
    private static final java.nio.file.Path directory = java.nio.file.Path.of(
            System.getProperty("user.home"), "JingdezhenMuseum", "uploads");

    private InputPart part(Map<String, List<InputPart>> parts, String key) {
        List<InputPart> values = parts.get(key);
        if (values == null || values.size() != 1) throw new IllegalArgumentException("文件或记录信息不完整");
        return values.get(0);
    }

    static Response afterChange(Response change, Map<String, ?> result) {
        if (change.getStatus() != 200) return change;
        String oldUrl = (String) change.getEntity();
        if (oldUrl != null && oldUrl.matches("api/images/" + FILE_NAME)) {
            try {
                Files.deleteIfExists(directory.resolve(oldUrl.substring("api/images/".length())));
            } catch (IOException e) {
                Logger.getLogger(ImageAPI.class.getName()).warning("无法清理旧图片 " + oldUrl);
            }
        }
        return Response.ok(result).build();
    }

    private String format(byte[] bytes) throws IOException {
        if (bytes.length > 30 && new String(bytes, 0, 4, StandardCharsets.US_ASCII).equals("RIFF")
                && new String(bytes, 8, 7, StandardCharsets.US_ASCII).equals("WEBPVP8")
                && ByteBuffer.wrap(bytes).order(ByteOrder.LITTLE_ENDIAN).getInt(4) == bytes.length - 8
                && (bytes[15] == ' ' || bytes[15] == 'X' || bytes[15] == 'L')) return "webp";
        try (MemoryCacheImageInputStream stream = new MemoryCacheImageInputStream(new ByteArrayInputStream(bytes))) {
            var readers = ImageIO.getImageReaders(stream);
            if (readers.hasNext()) {
                ImageReader reader = readers.next();
                try {
                    reader.setInput(stream);
                    String type = reader.getFormatName();
                    if (reader.getWidth(0) > 0 && reader.getHeight(0) > 0) {
                        if ("JPEG".equalsIgnoreCase(type)) return "jpg";
                        if ("PNG".equalsIgnoreCase(type)) return "png";
                    }
                } finally {
                    reader.dispose();
                }
            }
        }
        throw new IllegalArgumentException("只支持 JPG、PNG 或 WebP 图片");
    }

    @POST
    @Consumes("multipart/form-data")
    @Produces("application/json;charset=UTF-8")
    public Response upload(MultipartFormDataInput input) {
        if (input == null) return MuseumDB.error(400, "缺少上传内容");
        try {
            var parts = input.getFormDataMap();
            String type = part(parts, "type").getBodyAsString().trim();
            int id = Integer.parseInt(part(parts, "id").getBodyAsString().trim());
            if (id < 1 || !("hall".equals(type) || "item".equals(type))) {
                return MuseumDB.error(400, "上传目标不正确");
            }
            byte[] bytes;
            try (InputStream stream = part(parts, "file").getBody(InputStream.class, null)) {
                bytes = stream.readNBytes(LIMIT + 1);
            }
            if (bytes.length > LIMIT) return MuseumDB.error(413, "图片不能超过 8 MB");
            String extension;
            try {
                extension = format(bytes);
            } catch (IOException e) {
                return MuseumDB.error(400, "无法识别图片，请检查文件是否完整");
            }
            String name = UUID.randomUUID() + "." + extension;
            String url = "api/images/" + name;
            Files.createDirectories(directory);
            var file = directory.resolve(name);
            Files.write(file, bytes, StandardOpenOption.CREATE_NEW);
            Response response = MuseumDB.run(em -> {
                String previous;
                if ("hall".equals(type)) {
                    Category hall = CatalogAPI.find(em, Category.class, id);
                    previous = hall.image;
                    hall.image = url;
                } else {
                    Exhibit item = CatalogAPI.find(em, Exhibit.class, id);
                    previous = item.image;
                    item.image = url;
                }
                return previous;
            });
            if (response.getStatus() != 200) Files.deleteIfExists(file);
            return afterChange(response, Map.of("image", url));
        } catch (NumberFormatException e) {
            return MuseumDB.error(400, "记录 ID 不正确");
        } catch (IllegalArgumentException e) {
            return MuseumDB.error(400, e.getMessage());
        } catch (IOException e) {
            return MuseumDB.error(500, "读写图片失败，请检查图片和保存目录");
        } finally {
            input.close();
        }
    }

    @GET
    @Path("/{name}")
    public Response image(@PathParam("name") String name) {
        if (!name.matches(FILE_NAME)) return Response.status(404).build();
        var file = directory.resolve(name);
        if (!Files.isRegularFile(file)) return Response.status(404).build();
        String type = name.endsWith(".jpg") ? "jpeg" : name.substring(name.lastIndexOf('.') + 1);
        return Response.ok(file.toFile(), "image/" + type).header("X-Content-Type-Options", "nosniff").build();
    }
}
