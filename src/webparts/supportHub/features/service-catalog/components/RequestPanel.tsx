import * as React from "react";
import { Panel, PanelType, Text, Icon, PrimaryButton, DefaultButton, } from "@fluentui/react";
import { IServiceCatalogItem } from "../../../data/models";
import { getSafeIconName } from "../../../components/common";
import { CatalogItemForm } from "./CatalogItemForm";
import strings from "SupportHubWebPartStrings";
import styles from "./RequestPanel.module.scss";
export interface IRequestPanelProps {
    isOpen: boolean;
    item: IServiceCatalogItem | null;
    onDismiss: () => void;
    onSubmit: (formData: Record<string, unknown>, attachments: File[]) => Promise<void>;
    isSubmitting: boolean;
    submitSuccess: boolean;
    ticketNumber?: string;
    mode?: "request" | "cart";
    initialData?: Record<string, unknown>;
    initialAttachments?: File[];
    submitLabel?: string;
    onAddToCart?: (formData: Record<string, unknown>) => void;
}
const getWhatsIncluded = (item: IServiceCatalogItem): string[] => {
    const defaults: Record<string, string[]> = {
        Hardware: [
            strings.IncludedItemDevice,
            strings.IncludedItemSetup,
            strings.IncludedItemWarranty,
            strings.IncludedItemTraining,
        ],
        Software: [
            strings.IncludedItemLicense,
            strings.IncludedItemInstallation,
            strings.IncludedItemConfiguration,
            strings.IncludedItemSupport,
        ],
        Access: [
            strings.IncludedItemAccountSetup,
            strings.IncludedItemPermissions,
            strings.IncludedItemDocumentation,
        ],
        Security: [
            strings.IncludedItemSecurityReview,
            strings.IncludedItemCompliance,
            strings.IncludedItemAuditTrail,
        ],
        Collaboration: [
            strings.IncludedItemWorkspace,
            strings.IncludedItemUserAccess,
            strings.IncludedItemResources,
        ],
    };
    if (item.bundledItems?.length)
        return item.bundledItems;
    return (defaults[item.category] || [
        strings.IncludedItemService,
        strings.IncludedItemSupport,
        strings.IncludedItemDocumentation,
    ]);
};
const formatPrice = (item: IServiceCatalogItem): {
    text: string;
    isFree: boolean;
} => {
    if (!item.price || item.price === 0) {
        return { text: strings.PriceFreeLabel, isFree: true };
    }
    return {
        text: `${item.currency || "USD"} ${item.price.toFixed(2)}`,
        isFree: false,
    };
};
export const RequestPanel: React.FC<IRequestPanelProps> = ({ isOpen, item, onDismiss, onSubmit, isSubmitting, submitSuccess, ticketNumber, initialData, initialAttachments, submitLabel, onAddToCart, mode, }) => {
    const [internalSuccess, setInternalSuccess] = React.useState(false);
    React.useEffect(() => {
        if (isOpen)
            setInternalSuccess(false);
    }, [isOpen, item?.id]);
    React.useEffect(() => {
        if (submitSuccess)
            setInternalSuccess(true);
    }, [submitSuccess]);
    if (!item)
        return null;
    const whatsIncluded = getWhatsIncluded(item);
    const price = formatPrice(item);
    const renderSuccess = (): JSX.Element => (<div className={styles.successState}>
      <div className={styles.successIcon}>
        <Icon iconName="CheckMark" className={styles.successIconInner}/>
      </div>
      <div className={styles.successTitle}>
        {strings.ServiceCatalogRequestSubmittedTitle}
      </div>
      <div className={styles.successMessage}>
        {strings.ServiceCatalogRequestSubmittedMessage}
      </div>

      {ticketNumber && (<div className={styles.successTicket}>
          <Icon iconName="Ticket"/>
          {ticketNumber}
        </div>)}

      <div className={styles.timelineSection}>
        <div className={styles.timelineHeader}>{strings.WhatHappensNext}</div>
        <ul className={styles.timeline}>
          <li className={styles.timelineItem}>
            <div className={styles.timelineIcon}>
              <Icon iconName="ReceiptCheck"/>
            </div>
            <div className={styles.timelineContent}>
              <div className={styles.timelineItemTitle}>
                {strings.TimelineRequestReceived}
              </div>
              <div className={styles.timelineItemDesc}>
                {strings.TimelineRequestReceivedDesc}
              </div>
            </div>
          </li>
          {item.requiresApproval && (<li className={styles.timelineItem}>
              <div className={styles.timelineIcon}>
                <Icon iconName="Shield"/>
              </div>
              <div className={styles.timelineContent}>
                <div className={styles.timelineItemTitle}>
                  {strings.TimelineApproval}
                </div>
                <div className={styles.timelineItemDesc}>
                  {strings.TimelineApprovalDesc}
                </div>
              </div>
            </li>)}
          <li className={styles.timelineItem}>
            <div className={styles.timelineIcon}>
              <Icon iconName="Processing"/>
            </div>
            <div className={styles.timelineContent}>
              <div className={styles.timelineItemTitle}>
                {strings.TimelineFulfillment}
              </div>
              <div className={styles.timelineItemDesc}>
                {item.deliveryTime || "Processing"}
              </div>
            </div>
          </li>
          <li className={styles.timelineItem}>
            <div className={styles.timelineIcon}>
              <Icon iconName="Completed"/>
            </div>
            <div className={styles.timelineContent}>
              <div className={styles.timelineItemTitle}>
                {strings.TimelineCompleted}
              </div>
              <div className={styles.timelineItemDesc}>
                {strings.TimelineCompletedDesc}
              </div>
            </div>
          </li>
        </ul>
      </div>

      <div className={styles.successActions}>
        <PrimaryButton text={strings.ViewMyRequests} onClick={() => {
            onDismiss();
            window.dispatchEvent(new CustomEvent("supporthub:navigate", { detail: "requests" }));
        }}/>
        <DefaultButton text={strings.Close} onClick={onDismiss}/>
      </div>
    </div>);
    const renderContent = (): JSX.Element => (<div className={styles.panelContent}>
      <div className={styles.panelHeader}>
        <div className={styles.headerRow}>
          <div className={styles.headerIcon}>
            <Icon iconName={getSafeIconName(item.iconName, "CubeShape")} className={styles.headerIconInner}/>
          </div>
          <div className={styles.headerContent}>
            <div className={styles.headerTitle}>{item.name}</div>
            <div className={styles.headerCategory}>
              {item.category}
              {item.subcategory && ` › ${item.subcategory}`}
            </div>
          </div>
        </div>
      </div>

      <div className={styles.metaRow}>
        {item.deliveryTime && (<div className={styles.metaItem}>
            <Icon iconName="Clock" className={styles.metaIcon}/>
            <span className={styles.metaLabel}>Delivery:</span>
            <span className={styles.metaValue}>{item.deliveryTime}</span>
          </div>)}
        <div className={styles.metaItem}>
          <Icon iconName="Tag" className={styles.metaIcon}/>
          <span className={styles.metaLabel}>Price:</span>
          <span className={`${styles.metaValue} ${price.isFree ? styles.metaValueFree : ""}`}>
            {price.text}
          </span>
        </div>
        {item.requiresApproval && (<div className={styles.metaItem}>
            <Icon iconName="Shield" className={styles.metaIcon}/>
            <span className={styles.metaValue}>
              {strings.ApprovalRequiredLabel}
            </span>
          </div>)}
      </div>

      <div className={styles.contentBody}>
        {item.requiresApproval && (<div className={styles.approvalBar}>
            <Icon iconName="Info" className={styles.approvalIcon}/>
            <span className={styles.approvalText}>
              {strings.ApprovalRequiredMessage}
            </span>
          </div>)}

        <div className={styles.section}>
          <div className={styles.sectionLabel}>{strings.Description}</div>
          <div className={styles.sectionText}>{item.description}</div>
        </div>

        <div className={styles.section}>
          <div className={styles.sectionLabel}>{strings.WhatsIncluded}</div>
          <div className={styles.includesList}>
            {whatsIncluded.map((inc, i) => (<span key={i} className={styles.includesItem}>
                <Icon iconName="CheckMark" className={styles.includesIcon}/>
                {inc}
              </span>))}
          </div>
        </div>

        <div className={styles.divider}/>

        <div className={styles.section}>
          <div className={styles.sectionLabel}>{strings.Configuration}</div>
          <div className={styles.formArea}>
            <CatalogItemForm item={item} onSubmit={onSubmit} onCancel={onDismiss} isSubmitting={isSubmitting} initialData={initialData} initialAttachments={initialAttachments} submitLabel={submitLabel} onAddToCart={onAddToCart} showAddToCart={mode !== "cart"}/>
          </div>
        </div>
      </div>

      <div className={styles.panelFooter}>
        <div className={styles.footerPrice}>
          <span className={styles.footerPriceLabel}>{strings.Total}</span>
          <span className={`${styles.footerPriceValue} ${price.isFree ? styles.footerPriceFree : ""}`}>
            {price.text}
          </span>
        </div>
        <div className={styles.footerActions}>
          <DefaultButton text={strings.Cancel} onClick={onDismiss}/>
        </div>
      </div>
    </div>);
    return (<Panel isOpen={isOpen} onDismiss={onDismiss} type={PanelType.medium} headerText="" hasCloseButton={true} isBlocking={false} styles={{
            main: { padding: 0 },
            contentInner: { padding: 0 },
            scrollableContent: { padding: 0, overflow: "hidden" },
            content: { padding: 0 },
            header: { display: "none" },
        }}>
      {internalSuccess ? renderSuccess() : renderContent()}
    </Panel>);
};
export default RequestPanel;
