const panel = $('#panel')
const modal = $('#modal')
let data = { halls: [], items: [] }
let current
let activeHall
let featured = 0
let noticeTimer
let bgmUserPaused = false

function escapeHtml(value) {
    return $('<span>').text(value ?? '').html().replaceAll('"', '&quot;').replaceAll("'", '&#39;')
}

function notify(message) {
    clearTimeout(noticeTimer)
    $('#notice').text(message).addClass('show')
    noticeTimer = setTimeout(() => $('#notice').removeClass('show'), 2600)
}

function normalizeCatalogue(res) {
    let obj = res
    if (typeof obj === 'string') {
        try { obj = JSON.parse(obj) } catch { obj = {} }
    }
    let guard = 0
    while (guard < 4 && obj && typeof obj === 'object' && !Array.isArray(obj)) {
        if (Array.isArray(obj.halls) || Array.isArray(obj.items)) break
        if (obj.data && typeof obj.data === 'object') {
            obj = obj.data
            guard++
            continue
        }
        if (obj.result && typeof obj.result === 'object') {
            obj = obj.result
            guard++
            continue
        }
        break
    }
    const halls = Array.isArray(obj?.halls) ? obj.halls : []
    const items = Array.isArray(obj?.items) ? obj.items : []
    return { halls, items }
}

function assetUrl(path) {
    const value = String(path || '').trim()
    if (!value) return ''
    if (value.startsWith('../') || value.startsWith('/') || value.startsWith('http://') || value.startsWith('https://')) {
        return value
    }
    if (value.startsWith('images/') || value.startsWith('api/')) {
        return '../' + value
    }
    return value
}

function exhibitImage(item) {
    if (!item) return ''
    const img = String(item.image || '').trim()
    if (img) {
        if (/\.[a-z0-9]+$/i.test(img) || img.startsWith('api/images/')) return assetUrl(img)
        if (img.startsWith('images/')) return assetUrl(img + '.jpg')
        return assetUrl(img)
    }
    return item.accession ? '../images/' + item.accession + '.jpg' : ''
}

async function requestApi(url, method = 'GET', body) {
    const upload = body instanceof FormData
    try {
        const res = await $.ajax({
            url: '../api/' + url,
            method,
            data: upload ? body : JSON.stringify(body),
            contentType: upload ? false : 'application/json;charset=UTF-8',
            processData: false,
            dataType: 'json'
        })
        if (res && typeof res.code === 'number' && res.code !== 200) {
            throw Error(res.message || '请求失败')
        }
        if (res && typeof res.code === 'number' && Object.prototype.hasOwnProperty.call(res, 'data')) {
            return res.data
        }
        return res
    } catch (xhr) {
        if (xhr instanceof Error) throw xhr
        throw Error(xhr.responseJSON?.message || '无法完成请求，请检查 Tomcat 和数据库连接')
    }
}

async function readData() {
    const res = await requestApi('catalog')
    data = normalizeCatalogue(res)
    return data
}

async function save(next, message, target) {
    data = normalizeCatalogue(next)
    if (modal.prop('open')) modal.get(0).close()
    if (target && location.hash !== target) location.hash = target
    else render(false)
    notify(message)
}

function icon(hall) {
    if (hall?.image) return `<img class="uploaded" src="${assetUrl(hall.image)}" alt="">`
    const n = hall?.icon || 1
    return `<span class="vessel v${n}"></span>`
}

const symbols = {
    add: 'M12 4v16M4 12h16',
    edit: 'M4 15 16 3l5 5L9 20l-6 1zM13 6l5 5M13 21h8',
    upload: 'M12 15V3m-6 6 6-6 6 6M4 14v6h16v-6',
    delete: 'M3 6h18M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7m4-7v7',
    refresh: 'M20 5v6h-6M20 11a8 8 0 1 0-1 6',
    zoom: 'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0M15 15l6 6M7 10h6m-3-3v6',
    prev: 'M20 12H4m7-7-7 7 7 7',
    next: 'M4 12h16m-7-7 7 7-7 7'
}

function symbol(name) {
    return `<svg class="symbol" viewBox="0 0 24 24" aria-hidden="true"><path d="${symbols[name]}"/></svg>`
}

function count(id) {
    return (data.items || []).filter(item => item.hall === id).length
}

function route(item) {
    return `#hall/${item.hall}/${item.id}`
}

function listHalls() {
    const halls = data.halls || []
    $('#hall-list').html(halls.map((hall, i) => `
        <a class="tile tone${hall.icon || i % 5 + 1}" href="#hall/${hall.id}">
            <span class="tile-name">${escapeHtml(hall.name)}</span>
            <span class="tile-info">${escapeHtml(hall.motto || hall.code)}</span>
            <span class="art">${icon(hall)}</span>
            <span class="tile-count">${count(hall.id)} 件展品<i class="arrow"></i></span>
        </a>`).join('') || '<a class="outline" href="#manage">添加第一个分类</a>')
}

function showFeature() {
    const halls = data.halls || []
    const items = data.items || []
    const list = halls.map(h => items.find(x => x.hall === h.id && exhibitImage(x))).filter(Boolean)
    $('#highlights').prop('hidden', !list.length)
    if (!list.length) return
    featured = (featured + list.length) % list.length
    const item = list[featured]
    const image = exhibitImage(item)
    $('#feature').html(`
        <a href="${route(item)}"><img loading="lazy" src="${image}" alt="${escapeHtml(item.name)}"></a>
        <div><small>${escapeHtml(item.era)}　/　${escapeHtml(item.code)}</small>
        <h3>${escapeHtml(item.name)}</h3><p>${escapeHtml(item.intro)}</p>
        <a class="link" href="${route(item)}">鉴赏展品<i class="arrow"></i></a>
        <div class="steps"><button data-act="prev-feature" aria-label="上一件精选">${symbol('prev')}</button>
        ${featured + 1} / ${list.length}<button data-act="next-feature" aria-label="下一件精选">${symbol('next')}</button></div></div>`)
}

function manager() {
    const halls = data.halls || []
    panel.html(`
        <h2>分类管理</h2><div class="caption">GALLERY MANAGEMENT</div>
        <div class="toolbar"><span>全部分类　${halls.length}</span>
        <button class="outline" data-act="refresh">${symbol('refresh')}刷新列表</button>
        <button class="primary" data-act="add-hall">${symbol('add')}新增分类</button></div>
        <div class="table-wrap"><table>
        <thead><tr><th>ID</th><th>分类图标</th><th>分类编号</th><th>分类标题</th><th>展品数</th><th>操作</th></tr></thead>
        <tbody>${halls.map(h => `
            <tr data-id="${h.id}"><td>${h.id}</td>
            <td><a href="#hall/${h.id}" class="mini" aria-label="进入${escapeHtml(h.name)}">${icon(h)}</a></td>
            <td>${escapeHtml(h.code)}</td><td><a class="link" href="#hall/${h.id}">${escapeHtml(h.name)}</a></td>
            <td>${count(h.id)}</td><td>
            <button data-act="upload-hall">${symbol('upload')}上传</button>
            <button data-act="edit-hall">${symbol('edit')}编辑</button>
            <button class="danger" data-act="delete-hall">${symbol('delete')}删除</button></td></tr>`).join('') ||
    '<tr><td colspan="6">暂无分类，请先新增分类</td></tr>'}</tbody></table></div>`)
}

function hasViews(item) {
    return item && /^[\d.]+[a-z]?$/.test(item.accession || '') &&
        item.image === 'images/' + item.accession + '.jpg'
}

function showViews(item) {
    if (!hasViews(item)) return
    popup(escapeHtml(item.name), `
        <div class="view-stage">
            <img class="view-cover" alt="" src="${exhibitImage(item)}">
            <canvas aria-label="${escapeHtml(item.name)}多视角预览" hidden></canvas>
            <span class="view-message" role="status">正在加载视角…</span>
        </div>
        <div class="view-controls">
            <button type="button" class="view-play" disabled aria-pressed="false">自动巡览</button>
            <label><span>左</span><input type="range" min="0" max="24" value="12" aria-label="观察角度" disabled><span>右</span></label>
            <button type="button" class="view-reset" disabled>回到正面</button>
        </div>
        <div class="view-note">左右拖动或按方向键查看 · SHARP 单图重建，仅展示正面附近视角</div>`)
    modal.attr('class', 'view-dialog')
    const stage = modal.find('.view-stage')
    const canvas = stage.find('canvas').get(0)
    const control = modal.find('input[type=range]')
    const play = modal.find('.view-play')
    const reset = modal.find('.view-reset')
    const atlas = new Image()
    let frame = 12
    let timer
    let drag
    function draw(index) {
        frame = Math.min(24, Math.max(0, Math.round(index)))
        const w = canvas.width, h = canvas.height
        canvas.getContext('2d').drawImage(atlas, frame % 5 * w, Math.floor(frame / 5) * h, w, h, 0, 0, w, h)
        control.val(frame).attr('aria-valuetext', frame === 12 ? '正面' : (frame < 12 ? '向左 ' : '向右 ') + Math.abs(frame - 12) + ' 档')
    }
    function stop() {
        clearInterval(timer)
        timer = null
        play.text('自动巡览').attr('aria-pressed', 'false')
    }
    function unavailable() {
        stage.find('.view-message').text('多视角图片暂不可用，已显示原图')
    }
    atlas.onerror = unavailable
    atlas.onload = function () {
        if (!canvas.isConnected || !modal.prop('open')) return
        if (atlas.width % 5 || atlas.height % 5) return unavailable()
        canvas.width = atlas.width / 5
        canvas.height = atlas.height / 5
        draw(12)
        stage.find('.view-cover,.view-message').hide()
        canvas.hidden = false
        control.add(play).add(reset).prop('disabled', false)
        control.trigger('focus')
    }
    atlas.src = '../images/views/' + item.accession + '.webp'
    play.on('click', function () {
        if (timer) return stop()
        let direction = 1
        play.text('暂停巡览').attr('aria-pressed', 'true')
        timer = setInterval(function () {
            if (frame === 0) direction = 1
            if (frame === 24) direction = -1
            draw(frame + direction)
        }, 105)
    })
    reset.on('click', function () {
        stop()
        draw(12)
    })
    control.on('input', function () {
        stop()
        draw(Number(this.value))
    })
    stage.on('pointerdown', function (e) {
        if (canvas.hidden || e.button !== 0 || drag) return
        stop()
        control.trigger('focus')
        const id = e.originalEvent.pointerId
        drag = { id, x: e.clientX, start: frame }
        this.setPointerCapture(id)
    }).on('pointermove', function (e) {
        if (drag && drag.id === e.originalEvent.pointerId) {
            draw(drag.start + (e.clientX - drag.x) * 32 / stage.width())
        }
    }).on('lostpointercapture pointercancel', function () {
        drag = null
    })
    modal.on('keydown.views', function (e) {
        if (canvas.hidden || e.target === control.get(0) || !['ArrowLeft', 'ArrowRight'].includes(e.key)) return
        e.preventDefault()
        stop()
        draw(frame + (e.key === 'ArrowRight' ? 1 : -1))
    })
    modal.one('close', function () {
        stop()
        modal.off('keydown.views')
        atlas.onload = atlas.onerror = null
        atlas.removeAttribute('src')
    })
}


function gallery(hall, id) {
    const halls = data.halls || []
    const items = data.items || []
    const list = items.filter(x => x.hall === hall.id)
    const index = Math.max(0, list.findIndex(x => x.id === id))
    const item = list[index]
    current = item
    const disabled = item ? '' : 'disabled'
    const locked = list.length < 2 ? 'disabled' : ''
    const image = exhibitImage(item)
    panel.html(`
        <div class="tabs"><a href="#halls">‹ 全部展厅</a>
        ${halls.map(h => `<a class="${h === hall ? 'selected' : ''}" href="#hall/${h.id}">
            <span class="tab-icon">${icon(h)}</span>${escapeHtml(h.name)}</a>`).join('')}</div>
        <div class="board">
            <div class="viewer">
                ${image ? `<button data-act="zoom" aria-label="放大图片"><img src="${image}" alt="${escapeHtml(item.name)}"><span>${symbol('zoom')}放大</span></button>` :
        `<div class="empty"><img src="../images/mark.svg" alt="">${item ? '请上传展品图片' : '暂无展品，请先添加数据'}</div>`}
            </div>
            <div class="details">
                <small>${item ? `所属分类　${escapeHtml(hall.name)}　/　ID ${item.id}　/　编号 ${escapeHtml(item.code)}` :
        `分类 ID ${hall.id}　/　分类编号 ${escapeHtml(hall.code)}`}</small>
                <h1 aria-live="polite">${escapeHtml(item?.name || hall.name)}</h1>
                ${item ? `<div class="spec">${escapeHtml([item.era, item.size].filter(Boolean).join('　·　'))}</div>
                    <p>${escapeHtml(item.intro)}</p>
                    ${item.accession ? `<span class="source">馆藏编号　${escapeHtml(item.accession)}</span>` : ''}` : ''}
                <div class="tools">
                    <button class="primary" data-act="add-item">${symbol('add')}新增展品</button>
                    <button class="outline" data-act="edit-item" ${disabled}>${symbol('edit')}编辑</button>
                    <button class="outline" data-act="upload-item" ${disabled}>${symbol('upload')}上传图片</button>
                    <button class="outline danger" data-act="delete-item" ${disabled}>${symbol('delete')}删除</button>
                </div>
            </div>
        </div>
        <div class="board-nav">
            <div class="steps"><button data-act="prev" ${locked}>${symbol('prev')}前一项</button>
            <span>${item ? index + 1 : 0} / ${list.length}</span>
            <button data-act="next" ${locked}>后一项${symbol('next')}</button></div>
            ${hasViews(item) ? `<button class="view-open" data-act="views">
                <svg viewBox="0 0 28 24" aria-hidden="true"><path d="M7 14V6l7-4 7 4v8l-7 4-7-4Zm0-8 7 4 7-4m-7 4v8"/><path d="M4 13c-7 4 1 9 10 9s17-5 10-9m-3 6 3-1 1 3"/></svg>
                立体鉴赏</button>` : ''}
        </div>
        <div class="film">${list.map(x => `<a href="${route(x)}" class="${item === x ? 'selected' : ''}">
            <img src="${exhibitImage(x) || '../images/mark.svg'}" alt="">${escapeHtml(x.name)}</a>`).join('')}</div>`)
    const $thumb = panel.find('.film .selected')
    if ($thumb.length) {
        const $film = $thumb.parent()
        $film.scrollLeft($thumb.position().left - ($film.innerWidth() - $thumb.outerWidth()) / 2)
    }
}

function turn(step) {
    if (!current) return
    const list = (data.items || []).filter(x => x.hall === current.hall)
    if (list.length < 2) return
    const focus = $(':focus').attr('data-act')
    const next = list[(list.indexOf(current) + step + list.length) % list.length]
    history.replaceState(null, '', route(next))
    gallery(activeHall, next.id)
    if (focus === 'prev' || focus === 'next') {
        panel.find(`[data-act="${focus}"]`).get(0)?.focus({ preventScroll: true })
    }
}

function render(scroll = true) {
    if (modal.prop('open')) modal.get(0).close()
    const [page, id, item] = location.hash.slice(1).split('/')
    activeHall = page === 'hall' ? (data.halls || []).find(h => h.id === Number(id)) : null
    current = null
    const home = !activeHall && page !== 'manage'
    $('#home').prop('hidden', !home)
    panel.prop('hidden', home)
    if (!home && !movie.paused) movie.pause()
    if (activeHall) gallery(activeHall, Number(item))
    else if (!home) manager()
    else {
        listHalls()
        showFeature()
    }
    const section = ['halls', 'history', 'about', 'manage'].includes(page) ? page : activeHall ? 'halls' : 'home'
    $('header a').removeClass('active').filter(`[href="#${section}"]`).addClass('active')
    if (!scroll) return
    if (home && section !== 'home') $('#' + section).get(0)?.scrollIntoView()
    else $(window).scrollTop(0)
}

function popup(title, contents, action, callback) {
    modal.attr('class', '')
    modal.html(`<form><div class="modal-head"><h3 id="modal-title">${title}</h3>
        <button type="button" aria-label="关闭" data-act="close">×</button></div>
        ${contents}<div role="alert"></div>
        ${action ? `<div class="tools"><button type="button" class="outline" data-act="close">取消</button>
        <button class="primary" type="submit">${action}</button></div>` : ''}</form>`)
    modal.find('form').on('submit', async e => {
        e.preventDefault()
        if (!callback) return
        const $form = $(e.currentTarget)
        const button = $form.find('[type=submit]')
        button.prop('disabled', true)
        try {
            await callback(new FormData($form.get(0)))
        } catch (error) {
            modal.find('[role=alert]').text(error.message)
        } finally {
            button.prop('disabled', false)
        }
    })
    modal.get(0).showModal()
}

function edit(type, record) {
    const isHall = type === 'hall'
    const title = isHall ? '分类' : '展品'
    const field = (name, label, max, required = true) => `<label>${label}
        <input name="${name}" maxlength="${max}" value="${escapeHtml(record?.[name])}" ${required ? 'required' : ''}></label>`
    const form = field('code', title + '编号', 20) + field('name', isHall ? '分类标题' : '展品名称', isHall ? 12 : 60) +
        (isHall ? field('motto', '副题（选填）', 8, false) : `
        <label>所属分类<input disabled value="${escapeHtml(activeHall?.name || '')}"></label>
        <div class="pair">${field('era', '年代（选填）', 30, false)}${field('size', '尺寸（选填）', 40, false)}</div>
        <label>展品介绍<textarea required name="intro" maxlength="4000">${escapeHtml(record?.intro)}</textarea></label>`)
    popup((record ? '编辑' : '新增') + title, form, '保存', async formData => {
        const values = Object.fromEntries([...formData].map(([key, value]) => [key, value.trim()]))
        if (!values.name || !values.code || (!isHall && !values.intro)) throw Error('请填写完整，内容不能全为空格')
        const key = isHall ? 'halls' : 'items'
        const list = data[key] || []
        if (list.some(x => x !== record && String(x.code).toUpperCase() === values.code.toUpperCase())) throw Error('编号已存在，请更换编号')
        if (!isHall) values.hall = activeHall.id
        const entry = await requestApi('catalog/' + key + (record ? '/' + record.id : ''), record ? 'PUT' : 'POST', values)
        const next = {...data, [key]: record ? list.map(x => x === record ? entry : x) : [...list, entry]}
        await save(next, title + '已保存', isHall ? '' : route(entry))
    })
}

function removeRecord(type, record) {
    const isHall = type === 'hall'
    if (isHall && count(record.id)) {
        popup('分类中还有展品', `<p>请先移除「${escapeHtml(record.name)}」中的 ${count(record.id)} 件展品。</p><a class="link" href="#hall/${record.id}">查看展品 →</a>`)
        return
    }
    popup('确认删除', `<p>确定删除「${escapeHtml(record.name)}」吗？删除后无法恢复。</p>`, '确认删除', async () => {
        const key = isHall ? 'halls' : 'items'
        await requestApi('catalog/' + key + '/' + record.id, 'DELETE')
        const next = {...data, [key]: (data[key] || []).filter(x => x !== record)}
        await save(next, '已删除', isHall ? '' : '#hall/' + activeHall.id)
    })
    modal.attr('class', 'confirm-delete')
}

function upload(type, record) {
    let source
    const currentImg = type === 'hall' ? assetUrl(record.image || '') : exhibitImage(record)
    popup(type === 'hall' ? '上传分类图标' : '上传展品图片', `
        <p>${escapeHtml(record.name)}　·　ID ${record.id}　·　${escapeHtml(record.code)}</p><div class="preview">${type === 'hall' ? icon(record) :
        `<img src="${currentImg || '../images/mark.svg'}" alt="">`}</div>
        <input type="file" name="file" aria-label="选择图片" accept="image/png,image/jpeg,image/webp" required>
        <small>支持 JPG、PNG、WebP，最大 8 MB</small>`, '上传', async formData => {
        if (!source) throw Error('请选择可用的图片')
        formData.append('id', record.id)
        formData.append('type', type)
        const image = (await requestApi('images', 'POST', formData)).image
        const key = type === 'hall' ? 'halls' : 'items'
        await save({...data, [key]: (data[key] || []).map(x => x === record ? {...x, image} : x)}, '图片已更新')
    })
    const picker = modal.find('input')
    const preview = modal.find('.preview')
    const error = modal.find('[role=alert]')
    picker.on('change', async function () {
        const file = $(this).prop('files')[0]
        source = null
        preview.empty()
        error.text('')
        if (!file) return
        if (!['image/jpeg', 'image/webp', 'image/png'].includes(file.type) || file.size > 8388608) {
            error.text('图片格式不支持或文件超过 8 MB')
            return
        }
        const reader = new FileReader()
        reader.onload = async () => {
            const img = new Image()
            img.src = reader.result
            try {
                await img.decode()
                if (picker.prop('files')[0] !== file) return
                source = img.src
                preview.append(img)
                error.text('')
            } catch {
                error.text('无法显示图片，请重新选择')
            }
        }
        reader.onerror = () => error.text('图片读取失败')
        reader.readAsDataURL(file)
    })
}

function search() {
    popup('搜索展品', '<input type="search" aria-label="搜索" placeholder="输入名称、年代、编号或分类" autofocus><div class="results"></div>')
    modal.find('input').on('input', function () {
        const term = String($(this).val()).trim().toLowerCase()
        const halls = data.halls || []
        const items = data.items || []
        modal.find('.results').html(items.map(item => {
            const hall = halls.find(h => h.id === item.hall)
            const hallName = hall ? hall.name : ''
            if (![item.name, item.era, item.code, hallName, item.accession].join(' ').toLowerCase().includes(term)) return ''
            return `<a href="${route(item)}"><img src="${exhibitImage(item) || '../images/mark.svg'}" alt=""><span>${escapeHtml(item.name)}
            <small>${escapeHtml(hallName)}　${escapeHtml(item.era)}</small></span></a>`
        }).join('') || '<p>没有找到相符的展品</p>')
    }).trigger('input')
}

$(document).on('click', '[data-act]', async function () {
    const [action, type] = String($(this).attr('data-act')).split('-')
    const id = Number($(this).closest('tr').attr('data-id'))
    const record = type === 'hall' ? (data.halls || []).find(x => x.id === id) : current
    switch (action) {
        case 'prev':
        case 'next': {
            const step = action === 'prev' ? -1 : 1
            if (type === 'feature') {
                featured += step
                showFeature()
                $(`[data-act="${action}-feature"]`).get(0)?.focus({ preventScroll: true })
            } else turn(step)
            break
        }
        case 'bgm':
            resumeMusic = false
            if (music.paused) {
                movie.pause()
                bgmUserPaused = false
                playMusic().catch(() => notify('背景音乐暂时无法播放'))
            } else {
                music.pause()
                bgmUserPaused = true
                musicState(false)
            }
            break
        case 'search': search(); break
        case 'retry': start(); break
        case 'close': modal.get(0).close(); break
        case 'add': edit(type); break
        case 'edit': edit(type, record); break
        case 'delete': removeRecord(type, record); break
        case 'upload': upload(type, record); break
        case 'views': showViews(current); break
        case 'zoom':
            popup(escapeHtml(current.name), `<img src="${exhibitImage(current)}" alt="${escapeHtml(current.name)}">`)
            modal.attr('class', 'zoom')
            break
        case 'refresh':
            try {
                await readData()
                manager()
                notify('列表已刷新')
            } catch (error) {
                notify(error.message || '读取失败，请重试')
            }
            break
    }
})

const movie = $('#history-video').get(0)
const music = $('#bgm').get(0)
let resumeMusic = false

function musicState(playing) {
    $('[data-act=bgm]').attr('aria-pressed', String(playing)).css('color', playing ? 'var(--gold)' : '')
}

function playMusic() {
    music.volume = 0.35
    return music.play().then(() => musicState(true))
}

function setFilmTime() {
    const seconds = Math.round(movie.duration)
    if (Number.isFinite(seconds)) {
        $('.film-time').text('制瓷短片  ·  ' + Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0'))
    }
}
setFilmTime()
$(movie).on('loadedmetadata', setFilmTime).on('play', function () {
    $('.film-play').prop('hidden', true)
    movie.controls = true
    if (!music.paused) {
        resumeMusic = true
        music.pause()
        musicState(false)
    }
}).on('pause ended', function () {
    if (resumeMusic && !bgmUserPaused) playMusic().catch(() => musicState(false))
    resumeMusic = false
    if (movie.ended) {
        movie.controls = false
        movie.load()
        $('.film-play').prop('hidden', false).attr('aria-label', '重新播放制瓷短片')
    }
})

$('.film-play').on('click', function () {
    movie.play().catch(() => notify('短片加载失败，请检查视频文件'))
})

$(document).one('click', function (e) {
    if ($(e.target).closest('[data-act=bgm],.kiln-frame').length || !music.paused || bgmUserPaused) return
    playMusic().catch(() => {})
})

modal.on('click', 'a', () => modal.get(0).close())
$(document).on('keydown', e => {
    if (modal.prop('open') || !current) return
    if (e.key === 'ArrowLeft') turn(-1)
    if (e.key === 'ArrowRight') turn(1)
})

async function start() {
    const searchButton = $('[data-act=search]').prop('disabled', true)
    try {
        await readData()
    } catch (error) {
        $('#home').prop('hidden', true)
        panel.prop('hidden', false).html(`<h2>展览暂不可用</h2><p>${escapeHtml(error.message)}</p>
            <button class="primary" data-act="retry">重新连接</button>`)
        return
    }
    searchButton.prop('disabled', false)
    $(window).on('hashchange', () => render())
    render()
}

start()