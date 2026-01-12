import * as React from "react";
import { DetailsList, DetailsListLayoutMode, SelectionMode, IColumn, CommandBar, ICommandBarItemProps, Stack, Text, Dialog, DialogType, DialogFooter, PrimaryButton, DefaultButton, IconButton, } from "@fluentui/react";
import { IKBArticle, KBArticleStatus } from "../../data/models";
import { DateUtils } from "../../utils/DateUtils";
import * as strings from "SupportHubWebPartStrings";
import styles from "./KBManagement.module.scss";
interface IKBManagementProps {
    articles: IKBArticle[];
    onNew: () => void;
    onEdit: (article: IKBArticle) => void;
    onDelete: (article: IKBArticle) => void;
    onBack: () => void;
}
export const KBManagement: React.FC<IKBManagementProps> = ({ articles, onNew, onEdit, onDelete, onBack, }) => {
    const [deleteDialog, setDeleteDialog] = React.useState<{
        isOpen: boolean;
        article: IKBArticle | null;
    }>({ isOpen: false, article: null });
    const columns: IColumn[] = [
        {
            key: "articleNumber",
            name: strings.KBManageNumberCol,
            fieldName: "articleNumber",
            minWidth: 80,
            maxWidth: 100,
            isResizable: true,
        },
        {
            key: "title",
            name: strings.KBManageTitleCol,
            fieldName: "title",
            minWidth: 200,
            maxWidth: 400,
            isResizable: true,
            onRender: (item: IKBArticle) => (<Text className={styles.titleCell}>{item.title}</Text>),
        },
        {
            key: "category",
            name: strings.KBManageCategoryCol,
            fieldName: "category",
            minWidth: 100,
            maxWidth: 150,
            isResizable: true,
        },
        {
            key: "status",
            name: strings.KBManageStatusCol,
            fieldName: "status",
            minWidth: 80,
            maxWidth: 100,
            isResizable: true,
        },
        {
            key: "viewCount",
            name: strings.KBManageViewsCol,
            fieldName: "viewCount",
            minWidth: 60,
            maxWidth: 80,
            isResizable: true,
        },
        {
            key: "createdOn",
            name: strings.KBManageCreatedCol,
            fieldName: "createdOn",
            minWidth: 100,
            maxWidth: 150,
            onRender: (item: IKBArticle) => DateUtils.formatDate(item.createdOn),
        },
        {
            key: "actions",
            name: strings.KBManageActionsCol,
            minWidth: 100,
            onRender: (item: IKBArticle) => (<Stack horizontal tokens={{ childrenGap: 8 }}>
          <IconButton iconProps={{ iconName: "Edit" }} title={strings.KBManageEditLabel} onClick={() => onEdit(item)}/>
          <IconButton iconProps={{ iconName: "Delete" }} title={strings.KBManageDeleteLabel} className={styles.deleteIcon} onClick={() => setDeleteDialog({ isOpen: true, article: item })}/>
        </Stack>),
        },
    ];
    const commandBarItems: ICommandBarItemProps[] = [
        {
            key: "new",
            text: strings.KBManageNewArticle,
            iconProps: { iconName: "Add" },
            onClick: onNew,
        },
        {
            key: "refresh",
            text: strings.KBManageRefresh,
            iconProps: { iconName: "Refresh" },
            onClick: () => { },
        },
    ];
    const commandBarFarItems: ICommandBarItemProps[] = [
        {
            key: "back",
            text: strings.KBManageBack,
            iconProps: { iconName: "Back" },
            onClick: onBack,
        },
    ];
    const handleDelete = () => {
        if (deleteDialog.article) {
            onDelete(deleteDialog.article);
            setDeleteDialog({ isOpen: false, article: null });
        }
    };
    return (<Stack tokens={{ childrenGap: 20 }}>
      <CommandBar items={commandBarItems} farItems={commandBarFarItems}/>

      <DetailsList items={articles} columns={columns} layoutMode={DetailsListLayoutMode.justified} selectionMode={SelectionMode.none}/>

      <Dialog hidden={!deleteDialog.isOpen} onDismiss={() => setDeleteDialog({ isOpen: false, article: null })} dialogContentProps={{
            type: DialogType.normal,
            title: strings.KBManageDeleteTitle,
            subText: strings.KBManageDeleteMessage.replace("{0}", deleteDialog.article?.title || ""),
        }}>
        <DialogFooter>
          <PrimaryButton onClick={handleDelete} text={strings.KBManageDeleteConfirm} className={styles.deleteButton}/>
          <DefaultButton onClick={() => setDeleteDialog({ isOpen: false, article: null })} text={strings.KBManageCancel}/>
        </DialogFooter>
      </Dialog>
    </Stack>);
};
