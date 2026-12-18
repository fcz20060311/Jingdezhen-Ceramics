const panel = $('#panel')
const modal = document.querySelector('#modal')
const dbName = 'jingdezhen-exhibition'
const previewMode = location.protocol === 'file:'
let db
let data
let current
let activeHall
let featured = 0
let noticeTimer

function escapeHtml(value) {
    return $('<span>').text(value ?? '').html().replaceAll('"', '&quot;').replaceAll("'", '&#39;')
}

function notify(message) {
    clearTimeout(noticeTimer)
    $('#notice').text(message).addClass('show')
    noticeTimer = setTimeout(() => $('#notice').removeClass('show'), 2600)
}

function openDatabase() {
    return new Promise((resolve, reject) => {
        const request = indexedDB.open(dbName, 1)
        request.onupgradeneeded = () => request.result.createObjectStore('exhibition')
        request.onsuccess = () => resolve(request.result)
        request.onerror = () => reject(request.error)
    })
}

async function requestApi(url, method = 'GET', body) {
    const upload = body instanceof FormData
    try {
        return await $.ajax({
            url: 'api/' + url,
            method,
            data: upload ? body : JSON.stringify(body),
            contentType: upload ? false : 'application/json;charset=UTF-8',
            processData: false,
            dataType: 'json'
        })
    } catch (xhr) {
        throw Error(xhr.responseJSON?.message || '无法完成请求，请检查 Tomcat 和数据库连接')
    }
}

function readData() {
    if (!previewMode) return requestApi('catalog')
    return new Promise((resolve, reject) => {
        const request = db.transaction('exhibition').objectStore('exhibition').get('catalogue')
        request.onsuccess = () => resolve(request.result || exhibition())
        request.onerror = () => reject(request.error)
    })
}

async function save(next, message, target) {
    if (previewMode && db) {
        try {
            await new Promise((resolve, reject) => {
                const tx = db.transaction('exhibition', 'readwrite')
                tx.objectStore('exhibition').put(next, 'catalogue')
                tx.oncomplete = resolve
                tx.onabort = reject
            })
        } catch {
            throw Error('保存失败，请检查浏览器存储空间')
        }
    }
    data = next
    modal.close()
    if (target && location.hash !== target) location.hash = target
    else render(false)
    notify(message + (previewMode && !db ? '，仅在本次浏览有效' : ''))
}

function icon(hall) {
    if (hall.image) return `<img class="uploaded" src="${hall.image}" alt="">`
    const n = hall.icon || 1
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
    return data.items.filter(item => item.hall === id).length
}

function route(item) {
    return `#hall/${item.hall}/${item.id}`
}

function listHalls() {
    $('#hall-list').html(data.halls.map((hall, i) => `
        <a class="tile tone${hall.icon || i % 5 + 1}" href="#hall/${hall.id}">
            <span class="tile-name">${escapeHtml(hall.name)}</span>
            <span class="tile-info">${escapeHtml(hall.motto || hall.code)}</span>
            <span class="art">${icon(hall)}</span>
            <span class="tile-count">${count(hall.id)} 件展品<i class="arrow"></i></span>
        </a>`).join('') || '<a class="outline" href="#manage">添加第一个分类</a>')
}

function showFeature() {
    const list = data.halls.map(h => data.items.find(x => x.hall === h.id && x.image)).filter(Boolean)
    $('#highlights').prop('hidden', !list.length)
    if (!list.length) return
    featured = (featured + list.length) % list.length
    const item = list[featured]
    $('#feature').html(`
        <a href="${route(item)}"><img loading="lazy" src="${item.image}" alt="${escapeHtml(item.name)}"></a>
        <div><small>${escapeHtml(item.era)}　/　${escapeHtml(item.code)}</small>
        <h3>${escapeHtml(item.name)}</h3><p>${escapeHtml(item.intro)}</p>
        <a class="link" href="${route(item)}">鉴赏展品<i class="arrow"></i></a>
        <div class="steps"><button data-act="prev-feature" aria-label="上一件精选">${symbol('prev')}</button>
        ${featured + 1} / ${list.length}<button data-act="next-feature" aria-label="下一件精选">${symbol('next')}</button></div></div>`)
}

function manager() {
    panel.html(`
        <h2>分类管理</h2><div class="caption">GALLERY MANAGEMENT</div>
        <div class="toolbar"><span>全部分类　${data.halls.length}</span>
        <button class="outline" data-act="refresh">${symbol('refresh')}刷新列表</button>
        <button class="primary" data-act="add-hall">${symbol('add')}新增分类</button></div>
        <div class="table-wrap"><table>
        <thead><tr><th>ID</th><th>分类图标</th><th>分类编号</th><th>分类标题</th><th>展品数</th><th>操作</th></tr></thead>
        <tbody>${data.halls.map(h => `
            <tr data-id="${h.id}"><td>${h.id}</td>
            <td><a href="#hall/${h.id}" class="mini" aria-label="进入${escapeHtml(h.name)}">${icon(h)}</a></td>
            <td>${escapeHtml(h.code)}</td><td><a class="link" href="#hall/${h.id}">${escapeHtml(h.name)}</a></td>
            <td>${count(h.id)}</td><td>
            <button data-act="upload-hall">${symbol('upload')}上传</button>
            <button data-act="edit-hall">${symbol('edit')}编辑</button>
            <button class="danger" data-act="delete-hall">${symbol('delete')}删除</button></td></tr>`).join('') ||
            '<tr><td colspan="6">暂无分类，请先新增分类</td></tr>'}</tbody></table></div>`)
}

function gallery(hall, id) {
    const list = data.items.filter(x => x.hall === hall.id)
    const index = Math.max(0, list.findIndex(x => x.id === id))
    const item = list[index]
    current = item
    const disabled = item ? '' : 'disabled'
    const locked = list.length < 2 ? 'disabled' : ''
    panel.html(`
        <div class="tabs"><a href="#halls">‹ 全部展厅</a>
        ${data.halls.map(h => `<a class="${h === hall ? 'selected' : ''}" href="#hall/${h.id}">
            <span class="tab-icon">${icon(h)}</span>${escapeHtml(h.name)}</a>`).join('')}</div>
        <div class="board">
            <div class="viewer">
                ${item?.image ? `<button data-act="zoom" aria-label="放大图片"><img src="${item.image}" alt="${escapeHtml(item.name)}"><span>${symbol('zoom')}放大</span></button>` :
                    `<div class="empty"><img src="images/mark.svg" alt="">${item ? '请上传展品图片' : '暂无展品，请先添加数据'}</div>`}
            </div>
            <div class="details">
                <small>${item ? `所属分类　${escapeHtml(hall.name)}　/　ID ${item.id}　/　编号 ${escapeHtml(item.code)}` :
                    `分类 ID ${hall.id}　/　分类编号 ${escapeHtml(hall.code)}`}</small>
                <h1 aria-live="polite">${escapeHtml(item?.name || hall.name)}</h1>
                ${item ? `<div class="spec">${escapeHtml([item.era,item.size].filter(Boolean).join('　·　'))}</div>
                    <p>${escapeHtml(item.intro)}</p>
                    ${item.accession ? `<a class="source" href="https://www.clevelandart.org/art/${item.accession}" target="_blank" rel="noopener">克利夫兰艺术博物馆　${item.accession} ↗</a>` : ''}` : ''}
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
            <button disabled class="outline">3D 立体鉴赏 · 暂未开放</button>
        </div>
        <div class="film">${list.map(x => `<a href="${route(x)}" class="${item === x ? 'selected' : ''}">
            <img src="${x.image || 'images/mark.svg'}" alt="">${escapeHtml(x.name)}</a>`).join('')}</div>`)
    const thumb = panel.find('.film .selected')[0]
    if (thumb) {
        const film = thumb.parentElement
        film.scrollLeft = thumb.offsetLeft - (film.clientWidth - thumb.offsetWidth) / 2
    }
}

function turn(step) {
    if (!current) return
    const list = data.items.filter(x => x.hall === current.hall)
    if (list.length < 2) return
    const focus = document.activeElement.dataset.act
    const next = list[(list.indexOf(current) + step + list.length) % list.length]
    history.replaceState(null, '', route(next))
    gallery(activeHall, next.id)
    if (focus === 'prev' || focus === 'next') panel.find(`[data-act="${focus}"]`)[0].focus({preventScroll:true})
}

function render(scroll = true) {
    if (modal.open) modal.close()
    const [page, id, item] = location.hash.slice(1).split('/')
    activeHall = page === 'hall' && data.halls.find(h => h.id === Number(id))
    current = null
    const home = !activeHall && page !== 'manage'
    $('#home').prop('hidden', !home)
    panel.prop('hidden', home)
    if (activeHall) gallery(activeHall, Number(item))
    else if (!home) manager()
    else {
        listHalls()
        showFeature()
    }
    const section = ['halls', 'history', 'about', 'manage'].includes(page) ? page : activeHall ? 'halls' : 'home'
    $('header a').removeClass('active').filter(`[href="#${section}"]`).addClass('active')
    if (!scroll) return
    if (home && section !== 'home') document.getElementById(section).scrollIntoView()
    else window.scrollTo(0, 0)
}

function popup(title, contents, action, callback) {
    modal.className = ''
    modal.innerHTML = `<form><div class="modal-head"><h3 id="modal-title">${title}</h3>
        <button type="button" aria-label="关闭" data-act="close">×</button></div>
        ${contents}<div role="alert"></div>
        ${action ? `<div class="tools"><button type="button" class="outline" data-act="close">取消</button>
        <button class="primary" type="submit">${action}</button></div>` : ''}</form>`
    modal.querySelector('form').onsubmit = async e => {
        e.preventDefault()
        if (!callback) return
        const button = e.currentTarget.querySelector('[type=submit]')
        button.disabled = true
        try {
            await callback(new FormData(e.currentTarget))
        } catch (error) {
            modal.querySelector('[role=alert]').textContent = error.message
        } finally {
            button.disabled = false
        }
    }
    modal.showModal()
}

function edit(type, record) {
    const isHall = type === 'hall'
    const title = isHall ? '分类' : '展品'
    const field = (name, label, max, required = true) => `<label>${label}
        <input name="${name}" maxlength="${max}" value="${escapeHtml(record?.[name])}" ${required ? 'required' : ''}></label>`
    const form = field('code', title + '编号', 20) + field('name', isHall ? '分类标题' : '展品名称', isHall ? 12 : 60) +
        (isHall ? field('motto', '副题（选填）', 8, false) : `
        <label>所属分类<input disabled value="${escapeHtml(activeHall.name)}"></label>
        <div class="pair">${field('era', '年代（选填）', 30, false)}${field('size', '尺寸（选填）', 40, false)}</div>
        <label>展品介绍<textarea required name="intro" maxlength="4000">${escapeHtml(record?.intro)}</textarea></label>`)
    popup((record ? '编辑' : '新增') + title, form, '保存', async formData => {
        const values = Object.fromEntries([...formData].map(([key, value]) => [key, value.trim()]))
        if (!values.name || !values.code || (!isHall && !values.intro)) throw Error('请填写完整，内容不能全为空格')
        const key = isHall ? 'halls' : 'items'
        const list = data[key]
        if (list.some(x => x !== record && x.code.toUpperCase() === values.code.toUpperCase())) throw Error('编号已存在，请更换编号')
        const next = {...data}
        let entry
        if (previewMode) {
            entry = record ? {...record} : isHall ? {id: next.nextHall++, icon: 1} : {id: next.nextItem++, hall: activeHall.id}
            Object.assign(entry, values)
        } else {
            if (!isHall) values.hall = activeHall.id
            entry = await requestApi('catalog/' + key + (record ? '/' + record.id : ''), record ? 'PUT' : 'POST', values)
        }
        next[key] = record ? list.map(x => x === record ? entry : x) : [...list, entry]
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
        if (!previewMode) await requestApi('catalog/' + key + '/' + record.id, 'DELETE')
        const next = {...data, [key]: data[key].filter(x => x !== record)}
        await save(next, '已删除', isHall ? '' : '#hall/' + activeHall.id)
    })
    modal.className = 'confirm-delete'
}

function upload(type, record) {
    let source
    popup(type === 'hall' ? '上传分类图标' : '上传展品图片', `
        <p>${escapeHtml(record.name)}　·　ID ${record.id}　·　${escapeHtml(record.code)}</p><div class="preview">${type === 'hall' ? icon(record) :
            `<img src="${record.image || 'images/mark.svg'}" alt="">`}</div>
        <input type="file" name="file" aria-label="选择图片" accept="image/png,image/jpeg,image/webp" required>
        <small>支持 JPG、PNG、WebP，最大 8 MB</small>`, '上传', async formData => {
        if (!source) throw Error('请选择可用的图片')
        formData.append('id', record.id)
        formData.append('type', type)
        const image = previewMode ? source : (await requestApi('images', 'POST', formData)).image
        const key = type === 'hall' ? 'halls' : 'items'
        await save({...data, [key]: data[key].map(x => x === record ? {...x, image} : x)}, '图片已更新')
    })
    const picker = modal.querySelector('input')
    const preview = modal.querySelector('.preview')
    const error = modal.querySelector('[role=alert]')
    picker.onchange = async () => {
        const file = picker.files[0]
        source = null
        preview.replaceChildren()
        error.textContent = ''
        if (!file) return
        if (!['image/jpeg','image/webp','image/png'].includes(file.type) || file.size > 8388608) {
            error.textContent = '图片格式不支持或文件超过 8 MB'
            return
        }
        const reader = new FileReader()
        reader.onload = async () => {
            const img = new Image()
            img.src = reader.result
            try {
                await img.decode()
                if (picker.files[0] !== file) return
                source = img.src
                preview.replaceChildren(img)
                error.textContent = ''
            } catch {
                error.textContent = '无法显示图片，请重新选择'
            }
        }
        reader.onerror = () => error.textContent = '图片读取失败'
        reader.readAsDataURL(file)
    }
}

function search() {
    popup('搜索展品', '<input type="search" aria-label="搜索" placeholder="输入名称、年代、编号或分类" autofocus><div class="results"></div>')
    $(modal).find('input').on('input', function() {
        const term = this.value.trim().toLowerCase()
        $('.results').html(data.items.map(item => {
            const hall = data.halls.find(h => h.id === item.hall)
            if (![item.name,item.era,item.code,hall.name,item.accession].join(' ').toLowerCase().includes(term)) return ''
            return `<a href="${route(item)}"><img src="${item.image || 'images/mark.svg'}" alt=""><span>${escapeHtml(item.name)}
            <small>${escapeHtml(hall.name)}　${escapeHtml(item.era)}</small></span></a>`
        }).join('') || '<p>没有找到相符的展品</p>')
    }).trigger('input')
}

$(document).on('click', '[data-act]', async function() {
    const [action, type] = this.dataset.act.split('-')
    const id = Number($(this).closest('tr').attr('data-id'))
    const record = type === 'hall' ? data.halls.find(x => x.id === id) : current
    switch (action) {
        case 'prev':
        case 'next':
            const step = action === 'prev' ? -1 : 1
            if (type === 'feature') {
                featured += step
                showFeature()
                document.querySelector(`[data-act="${action}-feature"]`).focus({preventScroll:true})
            } else turn(step)
            break
        case 'search': search(); break
        case 'retry': start(); break
        case 'close': modal.close(); break
        case 'add': edit(type); break
        case 'edit': edit(type, record); break
        case 'delete': removeRecord(type, record); break
        case 'upload': upload(type, record); break
        case 'zoom':
            popup(escapeHtml(current.name), `<img src="${current.image}" alt="${escapeHtml(current.name)}">`)
            modal.className = 'zoom'
            break
        case 'refresh':
            try {
                if (!previewMode || db) data = await readData()
                manager()
                notify('列表已刷新')
            } catch (error) {
                notify(error.message || '读取失败，请重试')
            }
    }
})

$(modal).on('click', 'a', () => modal.close())
$(document).on('keydown', e => {
    if (modal.open || !current) return
    if (e.key === 'ArrowLeft') turn(-1)
    if (e.key === 'ArrowRight') turn(1)
})

async function start() {
    const searchButton = $('[data-act=search]').prop('disabled', true)
    try {
        if (previewMode) db = await openDatabase()
        data = await readData()
    } catch (error) {
        if (!previewMode) {
            $('#home').prop('hidden', true)
            panel.prop('hidden', false).html(`<h2>展览暂不可用</h2><p>${escapeHtml(error.message)}</p>
                <button class="primary" data-act="retry">重新连接</button>`)
            return
        }
        db = null
        data = exhibition()
        notify('浏览器存储不可用，修改仅在本次浏览有效')
    }
    searchButton.prop('disabled', false)
    window.addEventListener('hashchange', () => render())
    render()
}

start()
