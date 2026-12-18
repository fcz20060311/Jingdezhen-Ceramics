package restful.entity;

import jakarta.persistence.*;

@Entity
@Table(name = "Exhibit")
public class Exhibit {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    public Integer id;

    @Column(name = "categoryId", nullable = false)
    public Integer hall;

    @Column(nullable = false, unique = true, length = 20)
    public String code;

    @Column(nullable = false, length = 60)
    public String name;

    @Column(length = 30)
    public String era;

    @Column(name = "dimensions", length = 40)
    public String size;

    @Column(nullable = false, length = 4000)
    public String intro;

    @Column(length = 40)
    public String accession;

    public String image;
    public String modelPath;
}
