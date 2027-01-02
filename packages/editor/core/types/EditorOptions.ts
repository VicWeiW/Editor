import type { NodeSpec } from "prosemirror-model"
import type { Block } from "./Block"
import type { PluginFactory } from "./Plugin"

export interface EditorOptions {
    //额外的块配置表,会被合并进 createSchema 的内置表
    //注意:这里传的是 NodeSpec 表,不是 prosemirror 的 Schema 实例
    schema?: Record<string, NodeSpec>
    //初始内容,纯 JSON;不传则给一个空段落
    initialContent?: Block[]
    //外部追加的插件工厂,会和内置插件一起实例化
    extraPlugins?: PluginFactory[]
    //是否可编辑,默认 true
    editable?: boolean
}
