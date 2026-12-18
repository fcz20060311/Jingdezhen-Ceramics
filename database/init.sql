IF DB_ID(N'JingdezhenMuseum') IS NULL
    EXEC(N'CREATE DATABASE [JingdezhenMuseum]');
GO
USE [JingdezhenMuseum];
GO
SET XACT_ABORT ON;
BEGIN TRANSACTION;

IF OBJECT_ID(N'dbo.Category', N'U') IS NULL AND OBJECT_ID(N'dbo.Exhibit', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.Category (
        id INT IDENTITY PRIMARY KEY,
        code NVARCHAR(20) NOT NULL UNIQUE,
        name NVARCHAR(12) NOT NULL,
        motto NVARCHAR(8),
        icon INT NOT NULL DEFAULT 1,
        image NVARCHAR(255)
    );

    CREATE TABLE dbo.Exhibit (
        id INT IDENTITY PRIMARY KEY,
        categoryId INT NOT NULL REFERENCES dbo.Category(id),
        code NVARCHAR(20) NOT NULL UNIQUE,
        name NVARCHAR(60) NOT NULL,
        era NVARCHAR(30),
        dimensions NVARCHAR(40),
        intro NVARCHAR(4000) NOT NULL,
        accession NVARCHAR(40),
        image NVARCHAR(255),
        modelPath NVARCHAR(255)
    );

    CREATE INDEX IX_Exhibit_Category ON dbo.Exhibit(categoryId);

    SET IDENTITY_INSERT dbo.Category ON;
    INSERT INTO dbo.Category (id, code, name, motto, icon) VALUES
        (1, N'QH', N'青花瓷', N'钴蓝入画', 1),
        (2, N'FC', N'粉彩瓷', N'粉润生辉', 2),
        (3, N'QB', N'青白瓷', N'冰肌玉色', 3),
        (4, N'YS', N'颜色釉瓷', N'一色万象', 4),
        (5, N'DC', N'斗彩瓷', N'釉上添彩', 5);
    SET IDENTITY_INSERT dbo.Category OFF;

    SET IDENTITY_INSERT dbo.Exhibit ON;
    INSERT INTO dbo.Exhibit (id, categoryId, code, name, era, dimensions, intro, accession, image) VALUES
        (1, 1, N'QH001', N'青花双狮头罐', N'元代', N'高 39.4 厘米', N'从罐肩的两只狮首看起，视线沿着圆鼓的腹部向下，几层纹饰依次展开。浓处的钴蓝近乎墨色，细线勾出的花叶却清晰分明。这件大罐把元青花的笔力和器形放在了一起。', N'1962.154', N'images/1962.154.jpg'),
        (2, 1, N'QH002', N'青花葡萄花卉纹盘', N'明 · 永乐', N'直径 43.2 厘米', N'画工把成串的葡萄放在盘心，周围铺开藤叶，盘沿另绘一圈花卉。沿着枝蔓看过去，青料聚积的深色斑点与浅淡的笔触交替出现。', N'1953.127', N'images/1953.127.jpg'),
        (3, 1, N'QH003', N'青花岁寒三友纹碗', N'明 · 宣德', N'直径 30.2 厘米', N'松、竹、梅合称岁寒三友。画工在弧形的碗壁上安排树干、竹叶与梅枝，以同一种青料画出三种植物各自的姿态。', N'1953.631', N'images/1953.631.jpg'),
        (4, 1, N'QH004', N'青花四季人物图罐', N'明 · 嘉靖', N'高 34.6 厘米', N'画面借四时景物串起文人士大夫的生活片段。随着罐身转动，人物与景物相继出现，如同一卷沿着瓷壁展开的长画。', N'1917.13', N'images/1917.13.jpg'),
        (5, 2, N'FC005', N'粉彩桃纹对瓶', N'清 · 乾隆', N'高 51.4 厘米', N'枝干攀上瓶身，桃花与熟果同枝。画工在桃尖染上深粉，再将颜色向下晕开，圆润的果实也就有了明暗。桃在传统图案中常寄托祝寿的心意。', N'1944.184', N'images/1944.184.jpg'),
        (6, 2, N'FC006', N'粉彩花卉纹碗', N'清 · 雍正', N'直径 14.1 厘米', N'罂粟、牡丹与合欢同入画。细看花瓣的边缘，粉色由浓转淡，叶片也有向背之分。在小小一只碗上，可以看到瓷上彩绘如何表现花朵的层次。', N'1964.201', N'images/1964.201.jpg'),
        (7, 2, N'FC007', N'粉彩渔乐图盘', N'清 · 雍正', N'直径 21 厘米', N'盘面画着四位渔人。看看他们手里的渔网与鱼篓，再看人物相互照应的姿态，便能从这些细节读出一段水边日常。', N'2021.146', N'images/2021.146.jpg'),
        (8, 2, N'FC008', N'粉彩博古纹方盒盒身', N'清 · 雍正', N'高 4 厘米', N'这件方盒的题材取自文人的案头收藏。与它配套的盒盖上绘有古器和清玩。博古图把书斋里陈列和赏玩的物件，搬到了掌中小器上。', N'1989.309.a', N'images/1989.309.a.jpg'),
        (9, 3, N'QB009', N'青白釉花口杯与杯托', N'南宋', N'托径 14 厘米', N'杯口轻轻起伏，像一朵初开的花。杯与托之间留有空隙，薄薄的边缘透出光来。景德镇青白瓷白中泛青，也有“影青”的称呼。', N'1980.185', N'images/1980.185.jpg'),
        (10, 3, N'QB010', N'青白釉龙柄花口杯', N'元代', N'高 6 厘米', N'杯壁很薄，口沿分作浅浅的花瓣。一条立体的小龙弯身成为杯柄。淡青的釉在凹处积得稍厚，勾勒出龙身与杯壁的转折。', N'1964.163', N'images/1964.163.jpg'),
        (11, 3, N'QB011', N'青白釉牧童骑牛瓷塑', N'元代', N'高 6.9 厘米', N'小小的牧童坐在牛背上，深褐色铁斑点在青白釉上。匠人用几处颜色和简练的造型，留下乡间放牧的一刻。', N'1989.278', N'images/1989.278.jpg'),
        (12, 3, N'QB012', N'青白釉刻缠枝花纹斗笠碗', N'南宋', N'直径 14.4 厘米', N'从宽阔的碗口向下，器壁斜收成斗笠形。缠枝花纹刻入胎体，透明釉流进刻痕，借光便能看见浅青色的线条。', N'1964.210', N'images/1964.210.jpg'),
        (13, 4, N'YS013', N'粉青釉双龙尊', N'清 · 雍正', N'高 52.1 厘米', N'两条龙沿着器颈对称而立，弯曲的身体成为双耳。柔和的粉青釉覆盖整件器物，光线在肩部和腹部移动，让轮廓格外清楚。', N'1944.190', N'images/1944.190.jpg'),
        (14, 4, N'YS014', N'黄釉碗', N'明 · 正德', N'高 8 厘米', N'碗壁舒展，通体以黄釉为饰。沿口、腹和圈足的转折处，光影让同一片黄色有了深浅。要在弧面上烧出这样均匀的颜色，施釉与火候都很关键。', N'2020.180', N'images/2020.180.jpg'),
        (15, 4, N'YS015', N'孔雀蓝釉花觚', N'清 · 康熙', N'高 27.7 厘米', N'花觚的造型取自青铜酒器。口沿向外舒展，腰部收窄，足部再次展开。孔雀蓝釉落在这些转折上，把古老的器形衬得轻快。', N'1942.689.2', N'images/1942.689.2.jpg'),
        (16, 4, N'YS016', N'洒蓝釉骰子碗', N'明 · 宣德', N'直径 25 厘米', N'蓝地间散布着不规则的白斑，如同雪片飘落，因而又有“雪花蓝”的称呼。近看斑点疏密不一，退远些看，蓝白两色便融在一起。', N'1989.287', N'images/1989.287.jpg'),
        (17, 5, N'DC017', N'斗彩婴戏杯', N'明 · 成化', N'高 4.8 厘米', N'这件酒杯还不到五厘米高，杯壁上却画出了一群嬉戏的孩子。画工先用青花勾线，施釉烧成，再在釉面填彩、复烧。细细的蓝线把不同颜色连在一起。', N'1957.61', N'images/1957.61.jpg'),
        (18, 5, N'DC018', N'斗彩碗', N'清 · 雍正', N'直径 11.8 厘米', N'欣赏斗彩时，可以先沿着釉下的青花线条寻找图案的轮廓，再看釉上的颜色如何填入其间。两次入窑后，线与色在白瓷上合成一幅画。', N'1940.956', N'images/1940.956.jpg'),
        (19, 5, N'DC019', N'青花加彩云鹤纹碗', N'清 · 雍正', N'直径 8.8 厘米', N'这件对照展品也结合了釉下青花和釉上彩。外壁近足处露出一圈彩瓣，碗内则以寿桃为中心，飞鹤与祥云相间排列。鹤与桃都有祝寿的寓意。', N'1964.197', N'images/1964.197.jpg');
    SET IDENTITY_INSERT dbo.Exhibit OFF;
END
ELSE IF OBJECT_ID(N'dbo.Category', N'U') IS NULL OR OBJECT_ID(N'dbo.Exhibit', N'U') IS NULL
    THROW 50001, N'库中已有部分数据表，请检查结构后再初始化。', 1;

COMMIT TRANSACTION;
GO
