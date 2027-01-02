//最小事件发射器:core 内部只负责 emit,不关心谁在听,也不 import 任何 UI 代码
type Listener<Payload> = (payload: Payload) => void

export class EventEmitter<Events extends Record<string, any>> {
    private listeners = new Map<keyof Events, Set<Listener<any>>>()

    //订阅,返回取消订阅的函数
    on<K extends keyof Events>(event: K, listener: Listener<Events[K]>): () => void {
        let set = this.listeners.get(event)
        if (!set) {
            set = new Set()
            this.listeners.set(event, set)
        }
        set.add(listener)
        return () => this.off(event, listener)
    }

    off<K extends keyof Events>(event: K, listener: Listener<Events[K]>): void {
        const set = this.listeners.get(event)
        if (!set) return
        set.delete(listener)
        if (set.size === 0) {
            this.listeners.delete(event)
        }
    }

    emit<K extends keyof Events>(event: K, payload: Events[K]): void {
        const set = this.listeners.get(event)
        if (!set || set.size === 0) return
        //先复制一份再遍历:监听器里可能调用 off 或再 on,直接遍历原 Set 会漏派发
        for (const listener of [...set]) {
            listener(payload)
        }
    }

    //destroy 时统一清理,避免残留订阅导致内存泄漏
    removeAllListeners(): void {
        this.listeners.clear()
    }

    listenerCount(event: keyof Events): number {
        return this.listeners.get(event)?.size ?? 0
    }
}
