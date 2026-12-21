package restful.entity;

import java.util.List;

public class Catalogue {
    private List<Category> halls;
    private List<Exhibit> items;

    public List<Category> getHalls() {
        return halls;
    }

    public void setHalls(List<Category> halls) {
        this.halls = halls;
    }

    public List<Exhibit> getItems() {
        return items;
    }

    public void setItems(List<Exhibit> items) {
        this.items = items;
    }
}
