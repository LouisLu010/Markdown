# 🚀 快速启动指南

## 方式一：直接打开（推荐新手）

**在 Windows 系统中：**
1. 双击 `index.html` 文件
2. 浏览器会自动打开编辑器
3. 开始编写 Markdown 吧！

## 方式二：使用 Live Server（推荐开发者）

**步骤：**
1. 在 VS Code 中打开项目文件夹
2. 安装 Live Server 扩展（搜索 "Live Server"）
3. 右键点击 `index.html` 并选择 "Open with Live Server"
4. 自动打开 http://localhost:5500

**优点：** 自动刷新，编辑保存后立即看到结果

## 方式三：使用 Python 本地服务器

**步骤：**
1. 打开命令行/PowerShell
2. 进入项目目录
3. 运行命令：
   ```bash
   # Python 3
   python -m http.server 8000
   # 或
   python3 -m http.server 8000
   ```
4. 打开浏览器访问：http://localhost:8000

## 方式四：在线部署

### 部署到 GitHub Pages
1. 将项目推送到 GitHub
2. 在仓库设置中启用 GitHub Pages
3. 在 main/master 分支选择作为源
4. 访问 `https://yourusername.github.io/markdown-editor`

### 部署到 Vercel
1. 访问 https://vercel.com
2. 导入 GitHub 仓库
3. 自动部署完成！

### 部署到 Netlify
1. 访问 https://app.netlify.com
2. 拖放项目文件夹或连接 GitHub
3. 自动部署完成！

---

## 🎯 首次使用

1. **了解界面**
   - 上方：工具栏（包含所有格式化按钮）
   - 中间：左侧编辑区，右侧预览区
   - 下方：状态栏（显示字数、光标位置等）

2. **尝试功能**
   - 点击"分屏模式"下拉菜单切换编辑模式
   - 点击月亮图标切换暗色/亮色主题
   - 尝试工具栏的各个按钮
   - 拖动编辑区和预览区之间的分割线调整宽度

3. **学习快捷键**
   - Ctrl+B：加粗
   - Ctrl+I：斜体
   - Ctrl+K：插入链接
   - Ctrl+Shift+C：插入代码块

4. **尝试导出**
   - 编写一些内容
   - 点击工具栏的"MD"或"HTML"按钮导出文件

---

## 💡 常见问题

### Q：编辑的内容会丢失吗？
**A：** 不会。所有内容自动保存到浏览器本地存储，即使关闭浏览器也能恢复。

### Q：如何导入已有的 Markdown 文件？
**A：** 
- 用文本编辑器打开 .md 文件
- 复制全部内容
- 粘贴到编辑器中

### Q：支持离线使用吗？
**A：** 是的，第一次加载完成后，编辑功能完全支持离线使用。

### Q：如何清除所有内容？
**A：** 
- 在编辑区按 Ctrl+A 全选
- 按 Delete 删除
- 刷新页面时会提示清空本地存储

### Q：手机可以使用吗？
**A：** 完全支持！编辑器是响应式设计，在手机、平板上都能正常使用。

---

## 🔧 浏览器要求

- Chrome 90+
- Firefox 88+
- Safari 14+
- Edge 90+

**不支持：** Internet Explorer（太过时了）

---

## 📚 进阶用法

### 使用开发者工具导入内容
```javascript
// 在浏览器控制台执行
localStorage.setItem('markdown_editor_content', '你的 Markdown 内容');
location.reload();
```

### 导出本地存储中的内容
```javascript
// 在浏览器控制台执行
copy(localStorage.getItem('markdown_editor_content'));
```

### 清除所有数据
```javascript
// 在浏览器控制台执行
localStorage.clear();
location.reload();
```

---

## 🌟 功能展示

打开 `DEMO.md` 文件来查看编辑器的完整功能演示（包括代码块、表格、公式、流程图等）。

---

## 📞 获取帮助

- 📖 查看 README.md 了解完整功能说明
- 🎨 查看 DEMO.md 了解各种 Markdown 语法
- 🐛 在 GitHub 提交 Issue 报告 Bug
- 💬 提交建议和功能请求

---

**祝你使用愉快！** 🎉
