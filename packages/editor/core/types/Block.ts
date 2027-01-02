export type StyleText={
    type:"text"
    text:string
    styles:Record<string,boolean>
}
export type InlineContent=StyleText;
export type BlockProps={
     textAlignment?: 'left' | 'center' | 'right'
}
export type ParagraphBlock={
id:string
type:"Paragraph",
props:BlockProps,
content:InlineContent[],
children:Block[]
}

export type Block=ParagraphBlock

export type PartialBlock = {
  id?: string
  type?: 'Paragraph'
  props?: Partial<BlockProps>
  content?: InlineContent[] | string
  children?: Block[]
}