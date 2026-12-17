import { inject } from 'vue';

export interface StreamingMessageContext {
  message_id: number;
  message: string;
  during_streaming: boolean;
}

export const STREAMING_CTX_KEY = Symbol('iseria_battle_streaming_ctx');

/**
 * 替代原酒馆 @util/streaming 的 injectStreamingMessageContext
 * 从 Web 端挂载入口注入响应式楼层上下文
 */
export function injectStreamingMessageContext(): StreamingMessageContext {
  const ctx = inject<StreamingMessageContext>(STREAMING_CTX_KEY);
  if (!ctx) {
    return { message_id: 0, message: '', during_streaming: false };
  }
  return ctx;
}

/**
 * 替代原酒馆 @util/script 的 teleportStyle
 * Web 端由独立 battle-round.css 直接加载，无需跨 iframe 传送样式
 */
export function teleportStyle(_target?: unknown): void {
  // noop on web host
}

/**
 * 轻量 lodash 点路径工具，支持字符串路径与数组路径，供原卡源码 _.get / _.set / _.unset 使用
 */
function toPath(p: string | string[]): string[] {
  if (Array.isArray(p)) return p.map(String);
  if (typeof p !== 'string') return [];
  const out: string[] = [];
  p.replace(/[^.[\]]+|\[(?:([^"'\]]+)|"([^"]*)"|'([^']*)')\]/g, (m, a, b, c) => {
    out.push(b ?? c ?? a ?? m);
    return '';
  });
  return out;
}

export const miniLodash = {
  get(obj: any, path: string | string[], defVal?: any): any {
    if (obj == null) return defVal;
    const keys = toPath(path);
    let cur = obj;
    for (const k of keys) {
      if (cur == null || typeof cur !== 'object' || !(k in cur)) return defVal;
      cur = cur[k];
    }
    return cur === undefined ? defVal : cur;
  },
  set(obj: any, path: string | string[], val: any): any {
    if (obj == null || typeof obj !== 'object') return obj;
    const keys = toPath(path);
    let cur = obj;
    for (let i = 0; i < keys.length - 1; i++) {
      const k = keys[i];
      if (cur[k] == null || typeof cur[k] !== 'object') {
        const nextIsIdx = /^\d+$/.test(keys[i + 1]);
        cur[k] = nextIsIdx ? [] : {};
      }
      cur = cur[k];
    }
    if (keys.length) cur[keys[keys.length - 1]] = val;
    return obj;
  },
  unset(obj: any, path: string | string[]): boolean {
    if (obj == null || typeof obj !== 'object') return false;
    const keys = toPath(path);
    if (!keys.length) return false;
    let cur = obj;
    for (let i = 0; i < keys.length - 1; i++) {
      if (cur == null || typeof cur !== 'object') return false;
      cur = cur[keys[i]];
    }
    if (cur != null && typeof cur === 'object' && keys[keys.length - 1] in cur) {
      delete cur[keys[keys.length - 1]];
      return true;
    }
    return false;
  },
};

/**
 * 安装全局 SillyTavern 宿主垫片，把原卡战斗轮的所有全局调用透明转发给 window.ISERIA_BATTLE_BRIDGE
 */
export function ensureGlobalShims(): void {
  const g = window as any;
  if (!g._) g._ = miniLodash;
  else {
    if (!g._.get) g._.get = miniLodash.get;
    if (!g._.set) g._.set = miniLodash.set;
    if (!g._.unset) g._.unset = miniLodash.unset;
  }

  const B = () => g.ISERIA_BATTLE_BRIDGE || {};

  if (!g.__ISERIA_BATTLE_SHIMS_INSTALLED__) {
    g.__ISERIA_BATTLE_SHIMS_INSTALLED__ = true;

    g.getAllVariables = () => (B().getAllVariables ? B().getAllVariables() : { stat_data: {} });
    g.Mvu = {
      events: { VARIABLE_UPDATE_ENDED: 'VARIABLE_UPDATE_ENDED' },
      getMvuData: (opt: any) => (B().getMvuData ? B().getMvuData(opt) : g.getAllVariables()),
    };
    g.updateVariablesWith = (fn: any, opt?: any) =>
      B().updateVariablesWith ? B().updateVariablesWith(fn, opt) : undefined;
    g.generateRaw = (opts: any) =>
      B().generateRaw ? B().generateRaw(opts) : Promise.reject(new Error('未注册战斗轮推演桥接'));
    g.getLastMessageId = () => (B().getLastMessageId ? B().getLastMessageId() : 0);
    g.getChatMessages = (range: string, opts?: any) =>
      B().getChatMessages ? B().getChatMessages(range, opts) : [];
    g.getWorldbook = (name: string) => (B().getWorldbook ? B().getWorldbook(name) : Promise.resolve([]));
    g.injectPrompts = (list: any[], opts?: any) =>
      B().injectPrompts ? B().injectPrompts(list, opts) : undefined;
    g.eventOn = (ev: string, cb: Function) => (B().eventOn ? B().eventOn(ev, cb) : () => {});
    g.toastr = {
      success: (msg: string, title?: string) => B().toast?.('success', msg, title),
      error: (msg: string, title?: string) => B().toast?.('error', msg, title),
      info: (msg: string, title?: string) => B().toast?.('info', msg, title),
      warning: (msg: string, title?: string) => B().toast?.('warning', msg, title),
    };
  }
}
