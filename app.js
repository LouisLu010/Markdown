// ==================== 全局变量和配置 ====================
let editor;
let previewUpdateTimer;
let saveTimer;
let splitPos = 50;

const STORAGE_KEY = 'markdown_editor_content';
const THEME_STORAGE_KEY = 'markdown_editor_theme';
const SPLIT_STORAGE_KEY = 'markdown_editor_split';
const MODE_STORAGE_KEY = 'markdown_editor_mode';

// 配置 Marked
marked.setOptions({
    breaks: true,
    gfm: true,
    headerIds: true,
    mangle: false,
    highlight: function(code, lang) {
        try {
            if (lang && hljs.getLanguage(lang)) {
                return hljs.highlight(code, { language: lang }).value;
            }
            return hljs.highlightAuto(code).value;
        } catch (e) {
            console.error('Highlight error:', e);
            return code;
        }
    }
});

// 自定义 Renderer 支持 GFM 扩展
const renderer = {
    listitem(token) {
        const text = this.parser.parseInline(token.tokens);
        const taskListRegex = /^\s*<input[^>]*>\s*/;

        if (token.task) {
            const checkbox = token.checked
                ? '<input type="checkbox" disabled checked />'
                : '<input type="checkbox" disabled />';
            return `<li class="task-list-item">${checkbox} ${text}</li>\n`;
        }

        return `<li>${text}</li>\n`;
    }
};

marked.use({ renderer });

// ==================== 初始化 ====================
document.addEventListener('DOMContentLoaded', function() {
    try {
        console.log('=== Markdown Editor Initialization Started ===');

        // 步骤 1: 验证必要的 DOM 元素
        console.log('1. Checking required DOM elements...');
        const requiredElements = [
            'editor',
            'preview',
            'preview-container',
            'editor-container',
            'toolbar',
            'container'
        ];

        for (const id of requiredElements) {
            const el = document.getElementById(id);
            if (!el && !document.querySelector(`.${id}`)) {
                console.error(`MISSING DOM ELEMENT: ${id}`);
            } else {
                console.log(`  ✓ ${id}`);
            }
        }

        // 步骤 2: 检查必要的库
        console.log('2. Checking required libraries...');
        const libraries = [
            { name: 'CodeMirror', check: () => typeof CodeMirror !== 'undefined' },
            { name: 'marked', check: () => typeof marked !== 'undefined' },
            { name: 'DOMPurify', check: () => typeof DOMPurify !== 'undefined' },
            { name: 'hljs', check: () => typeof hljs !== 'undefined' }
        ];

        for (const lib of libraries) {
            if (lib.check()) {
                console.log(`  ✓ ${lib.name}`);
            } else {
                console.error(`MISSING LIBRARY: ${lib.name}`);
                throw new Error(`Required library not found: ${lib.name}`);
            }
        }

        // 步骤 3: 初始化编辑器
        console.log('3. Initializing CodeMirror editor...');
        initEditor();
        console.log('   ✓ Editor initialized');

        // 步骤 4: 初始化事件监听
        console.log('4. Setting up event listeners...');
        initEventListeners();
        console.log('   ✓ Event listeners set up');

        // 步骤 5: 加载保存的内容
        console.log('5. Loading saved content...');
        loadContent();
        console.log('   ✓ Content loaded');

        // 步骤 6: 加载主题
        console.log('6. Loading theme...');
        loadTheme();
        console.log('   ✓ Theme loaded');

        // 步骤 7: 加载编辑模式
        console.log('7. Loading editor mode...');
        loadMode();
        console.log('   ✓ Mode loaded');

        // 步骤 8: 初始化预览
        console.log('8. Initializing preview...');
        updatePreview();
        console.log('   ✓ Preview updated');

        // 步骤 9: 初始化 Mermaid
        console.log('9. Initializing Mermaid...');
        initMermaid();
        console.log('   ✓ Mermaid initialized');

        console.log('=== Markdown Editor Ready! ===');
        console.log('✓ All initialization steps completed successfully');

    } catch (e) {
        console.error('=== INITIALIZATION ERROR ===');
        console.error('Error:', e.message);
        console.error('Stack:', e.stack);
        console.error('Please check that all required libraries are loaded from CDN');
        alert(`编辑器初始化失败！\n\n错误: ${e.message}\n\n请在浏览器控制台查看详细错误信息。\n按 F12 打开开发者工具并查看 Console 标签。`);
    }
});

function initEditor() {
    editor = CodeMirror.fromTextArea(document.getElementById('editor'), {
        mode: 'markdown',
        theme: 'material-darker',
        lineNumbers: true,
        lineWrapping: true,
        indentWithTabs: false,
        indentUnit: 2,
        tabSize: 2,
        matchBrackets: true,
        autoCloseBrackets: true,
        styleActiveLine: true,
        extraKeys: {
            'Ctrl-B': insertBold,
            'Ctrl-I': insertItalic,
            'Ctrl-K': insertLink,
            'Ctrl-Shift-C': insertCodeBlock,
            'Tab': insertTab,
            'Shift-Tab': unindent,
        }
    });
    editor.refresh();
}

// ==================== 事件监听 ====================
function initEventListeners() {
    try {
        // 编辑器事件
        if (editor) {
            editor.on('change', () => {
                clearTimeout(previewUpdateTimer);
                previewUpdateTimer = setTimeout(() => {
                    updatePreview();
                    updateStats();
                    autoSave();
                }, 300);
            });

            editor.on('cursorActivity', updateStats);
        }

        // 工具栏按钮 - 带存在性检查
        const buttons = {
            'btn-bold': insertBold,
            'btn-italic': insertItalic,
            'btn-strikethrough': insertStrikethrough,
            'btn-link': showLinkDialog,
            'btn-image': showImageDialog,
            'btn-code': insertCodeBlock,
            'btn-quote': insertQuote,
            'btn-table': showTableDialog,
            'btn-formula': showFormulaDialog,
            'btn-mermaid': showMermaidDialog,
            'btn-undo': () => editor && editor.undo(),
            'btn-redo': () => editor && editor.redo(),
            'btn-fullscreen': toggleFullscreen,
            'btn-theme': toggleTheme,
            'btn-export-md': exportMarkdown,
            'btn-export-html': exportHTML
        };

        Object.entries(buttons).forEach(([id, handler]) => {
            const btn = document.getElementById(id);
            if (btn) {
                btn.addEventListener('click', handler);
            } else {
                console.warn(`Button not found: ${id}`);
            }
        });

        // 标题按钮
        const h1Btn = document.getElementById('btn-heading1');
        if (h1Btn) h1Btn.addEventListener('click', () => insertHeading(1));
        const h2Btn = document.getElementById('btn-heading2');
        if (h2Btn) h2Btn.addEventListener('click', () => insertHeading(2));
        const h3Btn = document.getElementById('btn-heading3');
        if (h3Btn) h3Btn.addEventListener('click', () => insertHeading(3));

        // 列表按钮
        const ulBtn = document.getElementById('btn-ul');
        if (ulBtn) ulBtn.addEventListener('click', insertUnorderedList);
        const olBtn = document.getElementById('btn-ol');
        if (olBtn) olBtn.addEventListener('click', insertOrderedList);
        const checklistBtn = document.getElementById('btn-checklist');
        if (checklistBtn) checklistBtn.addEventListener('click', insertChecklist);

        // 模式选择
        const modeSelect = document.getElementById('mode-select');
        if (modeSelect) {
            modeSelect.addEventListener('change', changeMode);
        } else {
            console.warn('mode-select not found');
        }

        // 图片输入
        const imageInput = document.getElementById('image-input');
        if (imageInput) {
            imageInput.addEventListener('change', handleImageUpload);
        } else {
            console.warn('image-input not found');
        }

        // 对话框事件
        const dialogClose = document.getElementById('dialog-close');
        if (dialogClose) dialogClose.addEventListener('click', closeDialog);

        const dialogOverlay = document.getElementById('dialog-overlay');
        if (dialogOverlay) dialogOverlay.addEventListener('click', closeDialog);

        const dialogCancel = document.getElementById('dialog-cancel');
        if (dialogCancel) dialogCancel.addEventListener('click', closeDialog);

        const dialogOk = document.getElementById('dialog-ok');
        if (dialogOk) dialogOk.addEventListener('click', handleDialogOK);

        // 分割条拖拽
        setupSplitter();

        // 窗口改变大小
        window.addEventListener('resize', () => {
            if (editor) {
                editor.refresh();
            }
        });

        // 滚动同步
        setupScrollSync();

        // 拖拽上传图片
        setupDragAndDrop();

        console.log('All event listeners attached successfully');
    } catch (e) {
        console.error('initEventListeners error:', e);
        throw e;
    }
}

function setupSplitter() {
    const splitter = document.getElementById('splitter');
    if (!splitter) {
        console.warn('Splitter element not found');
        return;
    }

    let isResizing = false;

    splitter.addEventListener('mousedown', (e) => {
        isResizing = true;
        splitter.classList.add('active');
    });

    document.addEventListener('mousemove', (e) => {
        if (!isResizing) return;

        const container = document.querySelector('.container');
        if (!container) return;

        if (container.classList.contains('mode-edit') ||
            container.classList.contains('mode-preview')) {
            return;
        }

        const newSplitPos = (e.clientX / container.clientWidth) * 100;

        if (newSplitPos > 20 && newSplitPos < 80) {
            splitPos = newSplitPos;
            const editorContainer = document.getElementById('editor-container');
            const previewContainer = document.getElementById('preview-container');
            if (editorContainer) {
                editorContainer.style.flex = `0 0 ${splitPos}%`;
            }
            if (previewContainer) {
                previewContainer.style.flex = `0 0 ${100 - splitPos}%`;
            }
            localStorage.setItem(SPLIT_STORAGE_KEY, splitPos);
            if (editor) {
                editor.refresh();
            }
        }
    });

    document.addEventListener('mouseup', () => {
        isResizing = false;
        splitter.classList.remove('active');
    });
}

function setupScrollSync() {
    try {
        if (!editor) {
            console.warn('Editor not initialized for scroll sync');
            return;
        }

        const previewContainer = document.getElementById('preview-container');
        if (!previewContainer) {
            console.warn('Preview container not found');
            return;
        }

        const editorScroll = editor.getScrollerElement();
        if (!editorScroll) {
            console.warn('Editor scroller element not found');
            return;
        }

        editorScroll.addEventListener('scroll', throttle(() => {
            syncScrollToPreview();
        }, 100));

        previewContainer.addEventListener('scroll', throttle(() => {
            syncScrollToEditor();
        }, 100));

        console.log('Scroll sync initialized');
    } catch (e) {
        console.error('setupScrollSync error:', e);
    }
}

// ==================== 拖拽上传 ====================
function setupDragAndDrop() {
    try {
        const previewContainer = document.getElementById('preview-container');
        if (!previewContainer) {
            console.warn('Preview container not found for drag and drop');
            return;
        }

        // 防止浏览器默认行为
        ['dragenter', 'dragover', 'dragleave', 'drop'].forEach(eventName => {
            previewContainer.addEventListener(eventName, preventDefaults, false);
            document.body.addEventListener(eventName, preventDefaults, false);
        });

        // 高亮拖拽区域
        ['dragenter', 'dragover'].forEach(eventName => {
            previewContainer.addEventListener(eventName, () => {
                previewContainer.classList.add('drag-over');
            }, false);
        });

        ['dragleave', 'drop'].forEach(eventName => {
            previewContainer.addEventListener(eventName, () => {
                previewContainer.classList.remove('drag-over');
            }, false);
        });

        // 处理拖拽的文件
        previewContainer.addEventListener('drop', handleDrop, false);

        console.log('Drag and drop initialized');
    } catch (e) {
        console.error('setupDragAndDrop error:', e);
    }
}

function preventDefaults(e) {
    e.preventDefault();
    e.stopPropagation();
}

function handleDrop(e) {
    try {
        const dt = e.dataTransfer;
        const files = dt.files;

        // 获取所有图片文件
        for (let i = 0; i < files.length; i++) {
            const file = files[i];
            if (file.type.startsWith('image/')) {
                insertImageFromFile(file);
            }
        }

        console.log('Drop handled successfully');
    } catch (e) {
        console.error('Drop handling error:', e);
        alert('处理拖拽文件失败: ' + e.message);
    }
}

function insertImageFromFile(file) {
    try {
        // 检查文件大小 (最大 5MB)
        if (file.size > 5 * 1024 * 1024) {
            alert('图片文件太大，请选择小于 5MB 的文件');
            return;
        }

        const reader = new FileReader();
        reader.onload = (event) => {
            try {
                const base64 = event.target.result;
                const alt = file.name.replace(/\.[^.]+$/, '');
                editor.replaceSelection(`![${alt}](${base64})\n`);
                console.log('Image dropped successfully:', alt);
            } catch (e) {
                console.error('Image processing error:', e);
                alert('处理图片失败: ' + e.message);
            }
        };

        reader.onerror = () => {
            console.error('File read error');
            alert('读取文件失败');
        };

        reader.readAsDataURL(file);
    } catch (e) {
        console.error('insertImageFromFile error:', e);
    }
}

// ==================== 编辑器操作 ====================
function insertBold() {
    const selection = editor.getSelection();
    editor.replaceSelection(`**${selection || '加粗文本'}**`);
}

function insertItalic() {
    const selection = editor.getSelection();
    editor.replaceSelection(`*${selection || '斜体文本'}*`);
}

function insertStrikethrough() {
    const selection = editor.getSelection();
    editor.replaceSelection(`~~${selection || '删除线文本'}~~`);
}

function insertHeading(level) {
    const selection = editor.getSelection();
    const heading = '#'.repeat(level);
    editor.replaceSelection(`${heading} ${selection || '标题'}\n`);
}

function insertUnorderedList() {
    const selection = editor.getSelection();
    const lines = selection.split('\n');
    const formatted = lines.map(line => `- ${line}`).join('\n');
    editor.replaceSelection(formatted || '- 列表项 1\n- 列表项 2\n');
}

function insertOrderedList() {
    const selection = editor.getSelection();
    const lines = selection.split('\n');
    const formatted = lines.map((line, i) => `${i + 1}. ${line}`).join('\n');
    editor.replaceSelection(formatted || '1. 列表项 1\n2. 列表项 2\n');
}

function insertChecklist() {
    const selection = editor.getSelection();
    const lines = selection.split('\n');
    const formatted = lines.map(line => `- [ ] ${line}`).join('\n');
    editor.replaceSelection(formatted || '- [ ] 任务 1\n- [ ] 任务 2\n');
}

function insertCodeBlock() {
    const selection = editor.getSelection();
    editor.replaceSelection(`\`\`\`\n${selection || '// 代码在这里'}\n\`\`\``);
}

function insertQuote() {
    const selection = editor.getSelection();
    const lines = selection.split('\n');
    const formatted = lines.map(line => `> ${line}`).join('\n');
    editor.replaceSelection(formatted || '> 引用文本');
}

function insertLink() {
    showLinkDialog();
}

function insertTab() {
    editor.replaceSelection('  ', 'end');
}

function unindent() {
    const cm = editor;
    const selections = cm.listSelections();
    selections.forEach(sel => {
        let from = sel.from();
        let to = sel.to();
        for (let i = from.line; i <= to.line; i++) {
            const line = cm.getLine(i);
            if (line.startsWith('  ')) {
                cm.replaceRange('', {line: i, ch: 0}, {line: i, ch: 2});
            } else if (line.startsWith('\t')) {
                cm.replaceRange('', {line: i, ch: 0}, {line: i, ch: 1});
            }
        }
    });
}

// ==================== 对话框 ====================
function showDialog(title, content, callback) {
    document.getElementById('dialog-title').textContent = title;
    document.getElementById('dialog-body').innerHTML = content;
    document.getElementById('dialog-overlay').classList.remove('hidden');
    document.getElementById('dialog').classList.remove('hidden');
    window.currentDialogCallback = callback;
}

function closeDialog() {
    document.getElementById('dialog-overlay').classList.add('hidden');
    document.getElementById('dialog').classList.add('hidden');
    document.getElementById('dialog-body').innerHTML = '';
    window.currentDialogCallback = null;
}

function handleDialogOK() {
    if (window.currentDialogCallback) {
        window.currentDialogCallback();
    }
    closeDialog();
}

function showLinkDialog() {
    const content = `
        <div class="form-group">
            <label>链接文本</label>
            <input type="text" id="link-text" placeholder="输入链接文本" value="${editor.getSelection()}">
        </div>
        <div class="form-group">
            <label>链接地址</label>
            <input type="url" id="link-url" placeholder="输入链接地址">
        </div>
    `;

    showDialog('插入链接', content, () => {
        const text = document.getElementById('link-text').value || '链接';
        const url = document.getElementById('link-url').value || 'https://';
        editor.replaceSelection(`[${text}](${url})`);
    });
}

function showImageDialog() {
    const content = `
        <div class="form-group">
            <label>图片描述</label>
            <input type="text" id="image-alt" placeholder="输入图片描述" value="${editor.getSelection()}">
        </div>
        <div class="form-group">
            <label>图片URL</label>
            <input type="url" id="image-url" placeholder="输入图片URL">
        </div>
        <div class="form-group">
            <label>或上传图片</label>
            <button class="btn btn-primary" onclick="document.getElementById('image-input').click()">选择图片</button>
        </div>
    `;

    showDialog('插入图片', content, () => {
        const alt = document.getElementById('image-alt').value || '图片';
        const url = document.getElementById('image-url').value || './placeholder.jpg';
        editor.replaceSelection(`![${alt}](${url})`);
    });
}

function showTableDialog() {
    const content = `
        <div class="form-group">
            <label>表格列数</label>
            <input type="number" id="table-cols" min="2" max="10" value="3">
        </div>
        <div class="form-group">
            <label>表格行数</label>
            <input type="number" id="table-rows" min="2" max="20" value="3">
        </div>
    `;

    showDialog('插入表格', content, () => {
        const cols = parseInt(document.getElementById('table-cols').value) || 3;
        const rows = parseInt(document.getElementById('table-rows').value) || 3;

        let table = '| ' + Array(cols).fill('列').map((v, i) => v + (i + 1)).join(' | ') + ' |\n';
        table += '| ' + Array(cols).fill('---').join(' | ') + ' |\n';

        for (let i = 0; i < rows - 1; i++) {
            table += '| ' + Array(cols).fill('单元格').join(' | ') + ' |\n';
        }

        editor.replaceSelection(table);
    });
}

function showFormulaDialog() {
    const content = `
        <div class="form-group">
            <label>公式类型</label>
            <select id="formula-type">
                <option value="inline">行内公式</option>
                <option value="block">块级公式</option>
            </select>
        </div>
        <div class="form-group">
            <label>公式内容 (LaTeX)</label>
            <textarea id="formula-content" placeholder="例如: E = mc^2" rows="4"></textarea>
        </div>
    `;

    showDialog('插入公式', content, () => {
        const type = document.getElementById('formula-type').value;
        const content = document.getElementById('formula-content').value || 'E = mc^2';

        if (type === 'inline') {
            editor.replaceSelection(`$${content}$`);
        } else {
            editor.replaceSelection(`$$\n${content}\n$$`);
        }
    });
}

function showMermaidDialog() {
    const content = `
        <div class="form-group">
            <label>Mermaid 图表类型</label>
            <select id="mermaid-type">
                <option value="flowchart">流程图</option>
                <option value="sequenceDiagram">序列图</option>
                <option value="classDiagram">类图</option>
                <option value="stateDiagram">状态图</option>
                <option value="gantt">甘特图</option>
                <option value="pie">饼图</option>
            </select>
        </div>
        <div class="form-group">
            <label>图表代码</label>
            <textarea id="mermaid-code" rows="6" placeholder="输入 Mermaid 代码"></textarea>
        </div>
    `;

    showDialog('插入 Mermaid 图表', content, () => {
        const code = document.getElementById('mermaid-code').value;
        const defaultCode = getDefaultMermaidCode(document.getElementById('mermaid-type').value);
        editor.replaceSelection(`\`\`\`mermaid\n${code || defaultCode}\n\`\`\``);
    });
}

function getDefaultMermaidCode(type) {
    const defaults = {
        'flowchart': 'flowchart TD\n    A[开始] --> B[处理]\n    B --> C[结束]',
        'sequenceDiagram': 'sequenceDiagram\n    participant A\n    participant B\n    A->>B: 消息',
        'classDiagram': 'classDiagram\n    class Animal{\n        +String name\n        +eat()\n    }',
        'stateDiagram': 'stateDiagram-v2\n    [*] --> 状态1\n    状态1 --> 状态2\n    状态2 --> [*]',
        'gantt': 'gantt\n    title 项目甘特图\n    section 任务\n    任务1 :a1, 2024-01-01, 10d',
        'pie': 'pie title 饼图\n    "类别1" : 30\n    "类别2" : 20'
    };
    return defaults[type] || 'flowchart TD\n    A --> B';
}

// ==================== 图片处理 ====================
function handleImageUpload(e) {
    const file = e.target.files[0];
    if (!file) return;

    // Check if file is an image
    if (!file.type.startsWith('image/')) {
        alert('请选择一个图片文件');
        return;
    }

    // Check file size (max 5MB)
    if (file.size > 5 * 1024 * 1024) {
        alert('图片文件太大，请选择小于 5MB 的文件');
        return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
        try {
            const base64 = event.target.result;
            const alt = file.name.replace(/\.[^.]+$/, '');
            editor.replaceSelection(`![${alt}](${base64})`);
            console.log('Image inserted successfully:', alt);

            // Reset the input so same file can be selected again
            document.getElementById('image-input').value = '';
        } catch (e) {
            console.error('Image insert error:', e);
            alert('插入图片失败: ' + e.message);
        }
    };

    reader.onerror = () => {
        console.error('File read error');
        alert('读取文件失败');
    };

    reader.readAsDataURL(file);
}

// ==================== 预览更新 ====================
function updatePreview() {
    try {
        const content = editor.getValue();
        const rawHtml = marked.parse(content);

        const cleanHtml = DOMPurify.sanitize(rawHtml, {
            ALLOWED_TAGS: [
                'h1', 'h2', 'h3', 'h4', 'h5', 'h6',
                'p', 'br', 'strong', 'em', 'u', 'del',
                'ul', 'ol', 'li', 'blockquote', 'pre', 'code',
                'table', 'thead', 'tbody', 'tr', 'th', 'td',
                'a', 'img', 'hr', 'section', 'article', 'nav', 'header', 'footer',
                'input', 'label', 'form',
                'div', 'span', 'figure', 'figcaption'
            ],
            ALLOWED_ATTR: [
                'href', 'src', 'alt', 'title', 'class', 'id',
                'type', 'checked', 'disabled',
                'colspan', 'rowspan', 'align'
            ]
        });

        const preview = document.getElementById('preview');
        if (!preview) {
            console.error('Preview element not found');
            return;
        }
        preview.innerHTML = cleanHtml;

        // 渲染数学公式
        if (window.renderMathInElement) {
            try {
                renderMathInElement(preview, {
                    delimiters: [
                        { left: '$$', right: '$$', display: true },
                        { left: '$', right: '$', display: false }
                    ]
                });
            } catch (e) {
                console.warn('KaTeX render error:', e);
            }
        }

        // 代码高亮
        try {
            preview.querySelectorAll('pre code').forEach(block => {
                hljs.highlightElement(block);
            });
        } catch (e) {
            console.warn('Highlight error:', e);
        }

        // 渲染 Mermaid
        try {
            if (window.mermaid && typeof mermaid.contentLoaded === 'function') {
                mermaid.contentLoaded();
            }
        } catch (e) {
            console.warn('Mermaid error:', e);
        }
    } catch (e) {
        console.error('updatePreview error:', e);
    }
}

// ==================== 滚动同步 ====================
function syncScrollToPreview() {
    const editorScroll = editor.getScrollerElement();
    const previewContainer = document.getElementById('preview-container');

    const editorScrollPos = editorScroll.scrollTop / (editorScroll.scrollHeight - editorScroll.clientHeight);
    previewContainer.scrollTop = editorScrollPos * (previewContainer.scrollHeight - previewContainer.clientHeight);
}

function syncScrollToEditor() {
    const editorScroll = editor.getScrollerElement();
    const previewContainer = document.getElementById('preview-container');

    const previewScrollPos = previewContainer.scrollTop / (previewContainer.scrollHeight - previewContainer.clientHeight);
    editorScroll.scrollTop = previewScrollPos * (editorScroll.scrollHeight - editorScroll.clientHeight);
}

// ==================== 主题切换 ====================
function toggleTheme() {
    const html = document.documentElement;
    const isDarkMode = html.classList.toggle('dark-mode');
    localStorage.setItem(THEME_STORAGE_KEY, isDarkMode ? 'dark' : 'light');
    const theme = isDarkMode ? 'material-darker' : 'default';
    editor.setOption('theme', theme);
}

function loadTheme() {
    try {
        const saved = localStorage.getItem(THEME_STORAGE_KEY);
        if (saved === 'dark') {
            document.documentElement.classList.add('dark-mode');
            if (editor) {
                editor.setOption('theme', 'material-darker');
            }
        }
    } catch (e) {
        console.error('loadTheme error:', e);
    }
}

// ==================== 模式切换 ====================
function changeMode(e) {
    const mode = e.target.value;
    const container = document.querySelector('.container');

    container.classList.remove('mode-edit', 'mode-preview', 'mode-split');

    switch (mode) {
        case 'edit':
            container.classList.add('mode-edit');
            break;
        case 'preview':
            container.classList.add('mode-preview');
            break;
        case 'split':
        default:
            container.classList.add('mode-split');
            editor.refresh();
    }

    localStorage.setItem(MODE_STORAGE_KEY, mode);
}

function loadMode() {
    try {
        const saved = localStorage.getItem(MODE_STORAGE_KEY) || 'split';
        const modeSelect = document.getElementById('mode-select');
        if (modeSelect) {
            modeSelect.value = saved;
        }
        const container = document.querySelector('.container');
        if (container) {
            container.classList.add('mode-' + saved);
        }
    } catch (e) {
        console.error('loadMode error:', e);
    }
}

// ==================== 统计信息 ====================
function updateStats() {
    try {
        if (!editor) {
            console.warn('Editor not initialized for stats update');
            return;
        }

        const content = editor.getValue();
        const lines = content.split('\n').length;
        const words = content.trim().split(/\s+/).filter(w => w.length > 0).length;
        const chars = content.length;

        const cursor = editor.getCursor();
        const line = cursor.line + 1;
        const ch = cursor.ch + 1;

        const statWords = document.getElementById('stat-words');
        const statChars = document.getElementById('stat-chars');
        const statLines = document.getElementById('stat-lines');
        const statCursor = document.getElementById('stat-cursor');

        if (statWords) statWords.textContent = words;
        if (statChars) statChars.textContent = chars;
        if (statLines) statLines.textContent = lines;
        if (statCursor) statCursor.textContent = `第${line}行, 第${ch}列`;
    } catch (e) {
        console.error('updateStats error:', e);
    }
}

// ==================== 自动保存 ====================
function autoSave() {
    try {
        if (!editor) return;

        const content = editor.getValue();
        localStorage.setItem(STORAGE_KEY, content);

        const statInfo = document.getElementById('stat-info');
        if (statInfo) {
            statInfo.textContent = '已保存到本地存储';
            clearTimeout(saveTimer);
            saveTimer = setTimeout(() => {
                if (statInfo) {
                    statInfo.textContent = '准备就绪';
                }
            }, 2000);
        }
    } catch (e) {
        console.error('autoSave error:', e);
    }
}

function loadContent() {
    try {
        const saved = localStorage.getItem(STORAGE_KEY);
        if (saved && editor) {
            editor.setValue(saved);
        }
    } catch (e) {
        console.error('loadContent error:', e);
    }
}

// ==================== 导出功能 ====================
function exportMarkdown() {
    const content = editor.getValue();
    downloadFile(content, 'markdown.md', 'text/markdown');
}

function exportHTML() {
    const content = editor.getValue();
    const htmlContent = marked.parse(content);
    const cleanHtml = DOMPurify.sanitize(htmlContent);

    const fullHTML = `<!DOCTYPE html>
<html lang="zh-CN">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>导出文档</title>
    <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/KaTeX/0.16.8/katex.min.css">
    <script src="https://cdnjs.cloudflare.com/ajax/libs/highlight.js/11.8.0/highlight.min.js"></script>
    <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/highlight.js/11.8.0/styles/atom-one-dark.min.css">
    <style>
        body {
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
            max-width: 900px;
            margin: 0 auto;
            padding: 20px;
            line-height: 1.6;
            color: #333;
        }
        h1, h2, h3, h4, h5, h6 {
            margin-top: 24px;
            margin-bottom: 16px;
            font-weight: 600;
        }
        h1 { font-size: 2em; border-bottom: 1px solid #eee; padding-bottom: 10px; }
        h2 { font-size: 1.5em; }
        h3 { font-size: 1.25em; }
        code {
            background-color: #f6f8fa;
            padding: 2px 6px;
            border-radius: 3px;
            font-family: monospace;
        }
        pre {
            background-color: #f6f8fa;
            padding: 12px 16px;
            border-radius: 4px;
            overflow-x: auto;
        }
        pre code {
            background-color: transparent;
            padding: 0;
        }
        table {
            border-collapse: collapse;
            width: 100%;
            margin: 16px 0;
        }
        table th, table td {
            border: 1px solid #ddd;
            padding: 8px 12px;
            text-align: left;
        }
        table th {
            background-color: #f6f8fa;
        }
        blockquote {
            margin: 16px 0;
            padding: 12px 16px;
            border-left: 4px solid #0066cc;
            background-color: #f9f9f9;
            color: #666;
        }
        a {
            color: #0066cc;
            text-decoration: none;
        }
        a:hover {
            text-decoration: underline;
        }
        img {
            max-width: 100%;
            height: auto;
            margin: 16px 0;
        }
    </style>
</head>
<body>
    <div class="markdown-body">
        ${cleanHtml}
    </div>
    <script src="https://cdnjs.cloudflare.com/ajax/libs/KaTeX/0.16.8/katex.min.js"></script>
    <script src="https://cdnjs.cloudflare.com/ajax/libs/KaTeX/0.16.8/contrib/auto-render.min.js"></script>
    <script>
        document.querySelectorAll('pre code').forEach(block => {
            hljs.highlightElement(block);
        });
        renderMathInElement(document.body, {
            delimiters: [
                { left: '$$', right: '$$', display: true },
                { left: '$', right: '$', display: false }
            ]
        });
    </script>
</body>
</html>`;

    downloadFile(fullHTML, 'markdown.html', 'text/html');
}

function downloadFile(content, filename, type) {
    const blob = new Blob([content], { type });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
}

// ==================== 全屏模式 ====================
function toggleFullscreen() {
    document.body.classList.toggle('fullscreen-mode');
    const btn = document.getElementById('btn-fullscreen');

    if (document.body.classList.contains('fullscreen-mode')) {
        btn.title = '退出全屏';
        btn.innerHTML = '<i class="fas fa-compress"></i>';
    } else {
        btn.title = '全屏编辑';
        btn.innerHTML = '<i class="fas fa-expand"></i>';
    }

    setTimeout(() => editor.refresh(), 100);
}

// ==================== 工具函数 ====================
function throttle(func, wait) {
    let timeout;
    return function(...args) {
        clearTimeout(timeout);
        timeout = setTimeout(() => func.apply(this, args), wait);
    };
}

function debounce(func, wait) {
    let timeout;
    return function(...args) {
        clearTimeout(timeout);
        timeout = setTimeout(() => func.apply(this, args), wait);
    };
}

function initMermaid() {
    try {
        if (window.mermaid && typeof mermaid.initialize === 'function') {
            mermaid.initialize({
                startOnLoad: false,
                theme: 'default',
                securityLevel: 'loose'
            });
        }
    } catch (e) {
        console.warn('Mermaid initialization warning:', e);
    }
}

// ==================== 分割条位置恢复 ====================
document.addEventListener('DOMContentLoaded', () => {
    const saved = localStorage.getItem(SPLIT_STORAGE_KEY);
    if (saved) {
        splitPos = parseFloat(saved);
        document.getElementById('editor-container').style.flex = `0 0 ${splitPos}%`;
        document.getElementById('preview-container').style.flex = `0 0 ${100 - splitPos}%`;
    }
});
