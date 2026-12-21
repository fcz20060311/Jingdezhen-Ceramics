<%@ page contentType="text/html;charset=UTF-8" language="java" %>
<!doctype html>
<html lang="zh-CN">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>景德镇陶瓷展</title>
    <link rel="icon" href="../images/mark.svg">
    <link rel="stylesheet" href="../css/exhibition.css">
    <script defer src="../js/jquery/jquery.js"></script>
    <script defer src="../js/exhibition.js"></script>
</head>
<body>
<header>
    <div class="wrap bar">
        <a class="brand" href="#home">
            <img src="../images/mark.svg" alt="">
            <div>景德镇陶瓷展<small>JINGDEZHEN CERAMICS</small></div>
        </a>
        <nav aria-label="主要导航">
            <a href="#home">展览首页</a>
            <a href="#halls">数字展厅</a>
            <a href="#history">陶瓷简史</a>
            <a href="#about">关于展览</a>
        </nav>
        <div class="utility">
            <button type="button" data-act="bgm" aria-label="背景音乐" aria-pressed="false" title="播放/暂停背景音乐">
                <svg viewBox="0 0 24 24"><path d="M9 18V5l10-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="16" cy="16" r="3"/></svg>
            </button>
            <button data-act="search" aria-label="搜索展品" title="搜索展品"><svg viewBox="0 0 24 24"><circle cx="10" cy="10" r="7.5"/><path d="m16 16 6 6"/></svg></button>
            <a href="#manage"><svg viewBox="0 0 24 24"><path d="M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z"/></svg>分类管理</a>
        </div>
    </div>
</header>
<main>
    <div id="home">
        <section class="hero">
            <div class="hero-copy">
                <div class="en">JINGDEZHEN CERAMICS EXHIBITION</div>
                <h1>景德镇陶瓷展<span aria-hidden="true">瓷都</span></h1>
                <p>千年窑火，瓷韵东方</p>
                <a class="primary" href="#halls">进入展厅<i class="arrow"></i></a>
            </div>
        </section>
        <ul class="members" aria-label="小组成员">
            <li><span>组长</span>费才治<small>2202402003</small></li>
            <li><span>组员</span>刘晟屹<small>2202402447</small></li>
            <li><span>组员</span>覃潇扬<small>2202402040</small></li>
        </ul>
        <section class="wrap section" id="halls">
            <h2>数字展厅</h2>
            <div class="caption">DIGITAL GALLERIES</div>
            <div id="hall-list"></div>
        </section>
        <section class="wrap section" id="highlights">
            <h2>精选馆藏</h2>
            <div class="caption">COLLECTION HIGHLIGHTS</div>
            <div id="feature"></div>
        </section>
        <section class="wrap section" id="history">
            <h2>陶瓷简史</h2>
            <div class="caption">PORCELAIN THROUGH TIME</div>
            <div class="history-layout">
                <figure class="kiln-film">
                    <div class="kiln-frame">
                        <video id="history-video" poster="../video/ceramic-poster.jpg" preload="metadata" playsinline aria-label="景德镇制瓷短片">
                            <source src="../video/ceramic.mp4" type="video/mp4">
                            您的浏览器不支持视频播放。
                        </video>
                        <button class="film-play" type="button" aria-label="播放制瓷短片">
                            <svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="30"/><path d="M26 20 45 32 26 44Z"/></svg>
                        </button>
                    </div>
                    <figcaption><span>窑火与匠心</span><span class="film-time">制瓷短片</span></figcaption>
                </figure>
                <div class="timeline">
                    <article><b>宋</b><div><h3>青白如玉</h3><p>薄胎覆上淡青釉，刻花处积釉更深，花纹在光下浮现。</p></div></article>
                    <article><b>元</b><div><h3>青花入画</h3><p>钴蓝落在白胎上。罐、盘等大件瓷器，留给画工层层铺陈的空间。</p></div></article>
                    <article><b>明</b><div><h3>斗彩初成</h3><p>成化斗彩以釉下青花勾线，再用釉上彩点染人物、花鸟。</p></div></article>
                    <article><b>清</b><div><h3>粉彩争妍</h3><p>雍正、乾隆时期，粉彩以柔和的色阶表现花瓣与果实。</p></div></article>
                </div>
            </div>
        </section>
    </div>
    <section class="wrap page" id="panel" hidden></section>
</main>
<footer id="about">
    <div class="wrap">
        <div><h3>关于展览</h3><p>从宋代的青白釉到清代的粉彩，沿着器形、纹饰与釉色，走近景德镇的窑火与匠心。</p><small>初始展品照片及资料来自公开馆藏（CC0）</small></div>
    </div>
</footer>
<dialog id="modal" aria-labelledby="modal-title"></dialog>
<div id="notice" role="status"></div>
<audio id="bgm" src="../audio/青花瓷.mp3" loop preload="none"></audio>
</body>
</html>