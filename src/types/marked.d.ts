// marked v4.3.0 未提供内置类型声明。这里给出 MarkdownMessage 组件使用的最小类型。

declare module 'marked' {
  interface MarkedOptions {
    async?: boolean;
    baseUrl?: string | null;
    breaks?: boolean;
    gfm?: boolean;
    headerIds?: boolean;
    headerPrefix?: string;
    highlight?: ((code: string, lang: string) => string) | null;
    langPrefix?: string;
    mangle?: boolean;
    pedantic?: boolean;
    renderer?: unknown;
    sanitize?: boolean;
    sanitizer?: ((html: string) => string) | null;
    silent?: boolean;
    smartypants?: boolean;
    tokenizer?: unknown;
    walkTokens?: ((token: unknown) => void) | null;
    xhtml?: boolean;
  }

  function marked(src: string, options?: MarkedOptions & { async?: false }): string;
  function marked(src: string, options?: MarkedOptions & { async: true }): Promise<string>;
  function marked(src: string, options?: MarkedOptions): string | Promise<string>;

  namespace marked {
    function parse(src: string, options?: MarkedOptions & { async?: false }): string;
    function parse(src: string, options?: MarkedOptions & { async: true }): Promise<string>;
    function parse(src: string, options?: MarkedOptions): string | Promise<string>;
  }

  export { marked, MarkedOptions };
}
