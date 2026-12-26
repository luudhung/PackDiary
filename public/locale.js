const uiLanguages = ['vi', 'en', 'fr', 'es'];
const savedLanguage = localStorage.getItem('language');
const uiLocale = uiLanguages.includes(savedLanguage) ? savedLanguage : 'vi';
const languageIndex = uiLanguages.indexOf(uiLocale);
document.documentElement.lang = uiLocale;
document.documentElement.dataset.theme = localStorage.getItem('theme') ||
    (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
function t(source) {
    return Object.hasOwn(messages, source) ? messages[source][languageIndex] : source;
}
function localizeStatic(root) {
    const translate = value => {
        const key = value.trim().replace(/\s+/g, ' ');
        return Object.hasOwn(messages, key) ? value.replace(value.trim(), () => t(key)) : value;
    };
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) {
        const node = walker.currentNode;
        if (!node.parentElement.closest('script,style,code,svg')) node.nodeValue = translate(node.nodeValue);
    }
    for (const node of root.querySelectorAll('[title],[placeholder],[aria-label],[alt]')) {
        for (const attr of ['title','placeholder','aria-label','alt']) {
            if (node.hasAttribute(attr)) node.setAttribute(attr, translate(node.getAttribute(attr)));
        }
    }
    document.title = t(document.title);
}
