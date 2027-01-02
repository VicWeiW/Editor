import type { Plugin } from "prosemirror-state"
import type { Editor } from "../Editor"

//插件一律用工厂:创建插件时可能需要 schema、事件等实例上的东西
//用 import type 引用 Editor,避免运行时循环依赖
export type PluginFactory = (editor: Editor) => Plugin
