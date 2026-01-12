import * as React from "react";
import { Stack, TextField, PrimaryButton, DefaultButton, Dropdown, IDropdownOption, Icon, MessageBar, MessageBarType, Toggle, } from "@fluentui/react";
import { IKBArticle, IKBCategory, KBArticleStatus } from "../../data/models";
import * as strings from "SupportHubWebPartStrings";
import styles from "./KBArticleForm.module.scss";
export interface IKBArticleFormProps {
    article?: IKBArticle;
    categories: IKBCategory[];
    onSave: (article: Partial<IKBArticle>) => Promise<void>;
    onCancel: () => void;
    isSaving?: boolean;
}
export const KBArticleForm: React.FC<IKBArticleFormProps> = ({ article, categories, onSave, onCancel, isSaving, }) => {
    const [title, setTitle] = React.useState(article?.title || "");
    const [categoryId, setCategoryId] = React.useState(article?.category || "General");
    const [summary, setSummary] = React.useState(article?.summary || "");
    const [content, setContent] = React.useState(article?.content || "");
    const [status, setStatus] = React.useState<KBArticleStatus>(article?.status || KBArticleStatus.Draft);
    const [errors, setErrors] = React.useState<Record<string, string>>({});
    const generalCategoryKey = "General";
    const categoryOptions: IDropdownOption[] = categories.map((c) => ({
        key: c.name,
        text: c.name,
    }));
    if (!categoryOptions.find((c) => c.key === generalCategoryKey)) {
        categoryOptions.push({
            key: generalCategoryKey,
            text: strings.KBGeneralCategoryLabel,
        });
    }
    const statusConfig: Record<KBArticleStatus, {
        color: string;
        bg: string;
        icon: string;
    }> = {
        [KBArticleStatus.Draft]: {
            color: "#8a8886",
            bg: "#f3f2f1",
            icon: "Edit",
        },
        [KBArticleStatus.Published]: {
            color: "#107c10",
            bg: "#e8f5e9",
            icon: "PublishContent",
        },
        [KBArticleStatus.Retired]: {
            color: "#605e5c",
            bg: "#f3f2f1",
            icon: "Archive",
        },
    };
    const validate = (): boolean => {
        const newErrors: Record<string, string> = {};
        if (!title.trim())
            newErrors.title = strings.RequiredFieldMessage || "Required";
        if (!content.trim())
            newErrors.content = strings.RequiredFieldMessage || "Required";
        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    };
    const handleSave = async (): Promise<void> => {
        if (!validate())
            return;
        try {
            await onSave({
                ...(article?.id && { id: article.id }),
                title,
                category: categoryId,
                summary,
                content,
                status,
            });
        }
        catch (e: any) {
            setErrors({ general: e.message || strings.KBEditorSaveError });
        }
    };
    return (<div className={styles.formContainer}>
      {errors.general && (<MessageBar messageBarType={MessageBarType.error} className={styles.errorBanner}>
          {errors.general}
        </MessageBar>)}

      
      <div className={styles.formSection}>
        <div className={styles.formSectionHeader}>
          <div className={`${styles.formSectionIcon} ${styles.basics}`}>
            <Icon iconName="Info"/>
          </div>
          <div>
            <div className={styles.formSectionTitle}>Basic Information</div>
            <div className={styles.formSectionSubtitle}>
              Title and category of the article
            </div>
          </div>
        </div>

        <Stack tokens={{ childrenGap: 16 }}>
          <TextField label={strings.KBEditorTitleLabel} value={title} onChange={(_, val) => {
            setTitle(val || "");
            if (errors.title) {
                setErrors((prev) => {
                    const newErrors = { ...prev };
                    delete newErrors.title;
                    return newErrors;
                });
            }
        }} required errorMessage={errors.title} placeholder="e.g., How to reset your password" styles={{ fieldGroup: { borderRadius: 8 } }}/>

          <Dropdown label={strings.KBEditorCategoryLabel} selectedKey={categoryId} options={categoryOptions} onChange={(_, opt) => setCategoryId((opt?.key as string) || generalCategoryKey)} required styles={{ dropdown: { borderRadius: 8 } }}/>
        </Stack>
      </div>

      
      <div className={styles.formSection}>
        <div className={styles.formSectionHeader}>
          <div className={`${styles.formSectionIcon} ${styles.summary}`}>
            <Icon iconName="AlignLeft"/>
          </div>
          <div>
            <div className={styles.formSectionTitle}>Summary</div>
            <div className={styles.formSectionSubtitle}>
              Brief overview of the article
            </div>
          </div>
        </div>

        <div className={styles.descriptionWrapper}>
          <TextField label={strings.KBEditorSummaryLabel} value={summary} onChange={(_, val) => setSummary(val || "")} multiline rows={3} placeholder="A brief summary that appears in search results..." styles={{ fieldGroup: { borderRadius: 8 } }}/>
          <span className={styles.characterCount}>{summary.length} characters</span>
        </div>
      </div>

      
      <div className={styles.formSection}>
        <div className={styles.formSectionHeader}>
          <div className={`${styles.formSectionIcon} ${styles.content}`}>
            <Icon iconName="Page"/>
          </div>
          <div>
            <div className={styles.formSectionTitle}>Article Content</div>
            <div className={styles.formSectionSubtitle}>
              Full article content with details and instructions
            </div>
          </div>
        </div>

        <div className={styles.descriptionWrapper}>
          <TextField label={strings.KBEditorContentLabel} value={content} onChange={(_, val) => {
            setContent(val || "");
            if (errors.content) {
                setErrors((prev) => {
                    const newErrors = { ...prev };
                    delete newErrors.content;
                    return newErrors;
                });
            }
        }} multiline rows={15} required errorMessage={errors.content} placeholder="Full article content..." styles={{ fieldGroup: { borderRadius: 8 } }}/>
          <span className={styles.characterCount}>{content.length} characters</span>
        </div>
      </div>

      
      <div className={styles.formSection}>
        <div className={styles.formSectionHeader}>
          <div className={`${styles.formSectionIcon} ${styles.statusSection}`}>
            <Icon iconName="ProgressRingDots"/>
          </div>
          <div>
            <div className={styles.formSectionTitle}>Publication Status</div>
            <div className={styles.formSectionSubtitle}>
              Control article visibility and availability
            </div>
          </div>
        </div>

        <div className={styles.statusSelector}>
          {Object.values(KBArticleStatus).map((s) => {
            const config = statusConfig[s];
            const isSelected = status === s;
            return (<div key={s} className={`${styles.statusOption} ${isSelected ? styles.statusSelected : ""}`} style={{
                    "--status-color": config.color,
                    "--status-bg": config.bg,
                } as React.CSSProperties} onClick={() => setStatus(s)}>
                <Icon iconName={config.icon} className={styles.statusIcon}/>
                <span className={styles.statusLabel}>
                  {s.charAt(0).toUpperCase() + s.slice(1)}
                </span>
                <span className={styles.statusDescription}>
                  {s === KBArticleStatus.Draft && "Work in progress"}
                  {s === KBArticleStatus.Published && "Visible to users"}
                  {s === KBArticleStatus.Retired && "No longer active"}
                </span>
              </div>);
        })}
        </div>
      </div>

      
      <div className={styles.actionRow}>
        <DefaultButton text={strings.KBEditorCancelLabel} onClick={onCancel} disabled={isSaving} styles={{ root: { borderRadius: 8 } }}/>
        <PrimaryButton text={isSaving ? "Saving..." : strings.KBEditorSaveLabel} onClick={handleSave} disabled={isSaving} styles={{ root: { borderRadius: 8 } }}/>
      </div>
    </div>);
};
export default KBArticleForm;
