// mp-html 是第三方富文本/Markdown 渲染组件，未提供 Vue 3 类型声明。
// 这里给它一个最小可用的模块声明，覆盖项目中实际使用的 props 与事件，
// 优先级高于 src/env.d.ts 中的通配 *.vue 声明。

declare module 'mp-html/dist/uni-app/components/mp-html/mp-html.vue' {
  import type { DefineComponent } from 'vue';

  type MpHtmlProps = {
    content?: string;
    selectable?: boolean | string;
    tagStyle?: Record<string, string>;
    domain?: string;
    errorImg?: string;
    lazyLoad?: boolean;
    showImgMenu?: boolean;
    previewImg?: boolean;
    copyLink?: boolean;
    scrollTable?: boolean;
    containerStyle?: string;
  };

  const component: DefineComponent<MpHtmlProps>;
  export default component;
}
