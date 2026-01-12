import * as React from "react";
import { IKBArticle, IKBCategory } from "../../data/models";
import { KBArticleForm } from "./KBArticleForm";
interface IKBEditorProps {
    article?: IKBArticle;
    categories: IKBCategory[];
    onSave: (article: Partial<IKBArticle>) => Promise<void>;
    onCancel: () => void;
    isSaving?: boolean;
}
export const KBEditor: React.FC<IKBEditorProps> = ({ article, categories, onSave, onCancel, isSaving, }) => {
    return (<KBArticleForm article={article} categories={categories} onSave={onSave} onCancel={onCancel} isSaving={isSaving}/>);
};
