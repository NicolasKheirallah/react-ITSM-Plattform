import * as React from "react";
import { Panel, PanelType, Stack, Text, Icon, PrimaryButton, DefaultButton, IconButton, Dialog, DialogType, DialogFooter, MessageBar, MessageBarType, } from "@fluentui/react";
import { IServiceCatalogItem } from "../../../data/models";
import { getSafeIconName } from "../../../components/common";
import strings from "SupportHubWebPartStrings";
import styles from "./CartPanel.module.scss";
export interface ICartEntry {
    item: IServiceCatalogItem;
    formData?: Record<string, unknown>;
    isReady?: boolean;
    cartItemId?: string;
    createdOn?: string;
    modifiedOn?: string;
}
export interface ICartPanelProps {
    isOpen: boolean;
    cartItems: ICartEntry[];
    onDismiss: () => void;
    onConfigure: (index: number) => void;
    onRemove: (index: number) => void;
    onCheckout: () => void;
    isSubmitting: boolean;
    cartNotice?: string | null;
    maxItems?: number;
    submitSuccess?: boolean;
    onViewRequests?: () => void;
}
const formatPrice = (item: IServiceCatalogItem): {
    text: string;
    isFree: boolean;
} => {
    if (item.price === 0 || !item.price) {
        return { text: strings.PriceFreeLabel, isFree: true };
    }
    return {
        text: `${item.currency || "USD"} ${item.price.toFixed(2)}`,
        isFree: false,
    };
};
const calculateTotals = (items: ICartEntry[]): {
    subtotal: number;
    itemCount: number;
    readyCount: number;
    maxDeliveryDays: number;
} => {
    let subtotal = 0;
    let readyCount = 0;
    let maxDeliveryDays = 0;
    for (const entry of items) {
        subtotal += entry.item.price || 0;
        if (entry.isReady)
            readyCount++;
        if (entry.item.estimatedDeliveryDays) {
            maxDeliveryDays = Math.max(maxDeliveryDays, entry.item.estimatedDeliveryDays);
        }
    }
    return {
        subtotal,
        itemCount: items.length,
        readyCount,
        maxDeliveryDays,
    };
};
export const CartPanel: React.FC<ICartPanelProps> = ({ isOpen, cartItems, onDismiss, onConfigure, onRemove, onCheckout, isSubmitting, cartNotice, maxItems = 20, submitSuccess, onViewRequests, }) => {
    const [showConfirmDialog, setShowConfirmDialog] = React.useState(false);
    const [deleteIndex, setDeleteIndex] = React.useState<number | null>(null);
    const [showCheckoutConfirm, setShowCheckoutConfirm] = React.useState(false);
    const totals = calculateTotals(cartItems);
    const allReady = totals.readyCount === totals.itemCount && totals.itemCount > 0;
    const handleRemoveClick = (index: number): void => {
        setDeleteIndex(index);
        setShowConfirmDialog(true);
    };
    const confirmRemove = (): void => {
        if (deleteIndex !== null) {
            onRemove(deleteIndex);
        }
        setShowConfirmDialog(false);
        setDeleteIndex(null);
    };
    const handleCheckoutClick = (): void => {
        if (!allReady) {
            return;
        }
        setShowCheckoutConfirm(true);
    };
    const confirmCheckout = (): void => {
        setShowCheckoutConfirm(false);
        onCheckout();
    };
    const renderSuccessView = () => {
        return (<div className={(styles as any).successContainer}>
        <div className={(styles as any).successIconWrapper}>
          <Icon iconName="Completed"/>
        </div>
        <Text variant="xLarge" styles={{ root: { fontWeight: 600, marginBottom: 8 } }}>
          {strings.ServiceCatalogRequestSubmittedTitle || "Request Submitted"}
        </Text>
        <Text variant="medium" styles={{ root: { maxWidth: 300, marginBottom: 24 } }}>
          {strings.ServiceCatalogRequestSubmittedMessage ||
                "Your request has been submitted and is being processed."}
        </Text>
        <Stack tokens={{ childrenGap: 12 }}>
          <PrimaryButton text={strings.ServiceCatalogViewMyRequests || "View My Requests"} iconProps={{ iconName: "TaskManager" }} onClick={() => {
                if (onViewRequests)
                    onViewRequests();
            }}/>
          <DefaultButton text={strings.Close} onClick={onDismiss}/>
        </Stack>
      </div>);
    };
    const renderEmptyState = (): JSX.Element => (<div className={styles.emptyState}>
      <div className={styles.emptyIcon}>
        <Icon iconName="ShoppingCart" className={styles.emptyIconInner}/>
      </div>
      <Text className={styles.emptyTitle} block>
        {strings.CartEmptyTitle}
      </Text>
      <Text className={styles.emptyMessage} block>
        {strings.CartEmptyMessage}
      </Text>
      <DefaultButton text={strings.BrowseCatalog} iconProps={{ iconName: "GridViewMedium" }} onClick={onDismiss}/>
    </div>);
    const renderCartItem = (entry: ICartEntry, index: number): JSX.Element => {
        const price = formatPrice(entry.item);
        const color = entry.item.color || "#0078d4";
        const itemVars = {
            ["--item-color" as string]: color,
            ["--item-color-bg" as string]: `${color}20`,
        } as React.CSSProperties;
        return (<div key={`${entry.item.id}-${index}`} className={styles.cartItem}>
        <div className={styles.cartItemIcon} style={itemVars}>
          <Icon iconName={getSafeIconName(entry.item.iconName, "CubeShape")} className={styles.cartItemIconInner}/>
        </div>

        <div className={styles.cartItemContent}>
          <Text className={styles.cartItemName} block>
            {entry.item.name}
          </Text>
          <Text className={styles.cartItemCategory}>{entry.item.category}</Text>

          <div className={styles.cartItemMeta}>
            <span className={`${styles.statusBadge} ${entry.isReady ? styles.statusReady : styles.statusPending}`}>
              <Icon iconName={entry.isReady ? "CheckMark" : "Clock"}/>
              {entry.isReady
                ? strings.CartItemReady
                : strings.CartItemNeedsConfig}
            </span>
          </div>
        </div>

        <div className={styles.cartItemPrice}>
          <span className={price.isFree ? styles.cartItemPriceFree : ""}>
            {price.text}
          </span>
        </div>

        <div className={styles.cartItemActions}>
          <DefaultButton text={!entry.cartItemId
                ? "Saving..."
                : entry.isReady
                    ? strings.Edit
                    : strings.Configure} onClick={() => onConfigure(index)} disabled={!entry.cartItemId} styles={{
                root: { minWidth: 90 },
            }}/>
          <IconButton iconProps={{ iconName: "Delete" }} title={strings.RemoveFromCart} onClick={() => handleRemoveClick(index)}/>
        </div>
      </div>);
    };
    return (<>
      <Panel isOpen={isOpen} onDismiss={onDismiss} type={PanelType.medium} headerText={submitSuccess ? "" : strings.CartTitle} isFooterAtBottom={true} hasCloseButton={!submitSuccess} styles={{
            main: { padding: 0 },
            contentInner: { padding: 0 },
            scrollableContent: { padding: 0, overflow: "hidden" },
            content: { padding: "16px 24px" },
            header: { display: "none" },
        }}>
        {submitSuccess ? (renderSuccessView()) : (<div className={styles.panelContent}>
            {cartNotice && (<MessageBar messageBarType={MessageBarType.error} onDismiss={onDismiss} dismissButtonAriaLabel={strings.Close} styles={{ root: { marginBottom: 16 } }}>
                {cartNotice}
              </MessageBar>)}
            <div className={styles.cartHeader}>
              <Text className={styles.cartTitle} block>
                <Icon iconName="ShoppingCart" styles={{ root: { marginRight: 10 } }}/>
                {strings.CartTitle}
              </Text>
              <Text className={styles.cartSubtitle}>
                {cartItems.length === 0
                ? strings.CartNoItems
                : cartItems.length === 1
                    ? strings.CartOneItem
                    : strings.CartItemCount.replace("{0}", cartItems.length.toString())}
              </Text>
              {cartItems.length > 0 && (<div className={styles.cartProgress}>
                  <div className={styles.cartProgressBar} style={{ width: `${(cartItems.length / maxItems) * 100}%` }}/>
                </div>)}
            </div>

            <div className={styles.cartItemsList}>
              {cartItems.length === 0
                ? renderEmptyState()
                : cartItems.map((entry, index) => renderCartItem(entry, index))}
            </div>

            {cartItems.length > 0 && (<div className={styles.orderSummary}>
                <Text className={styles.summaryTitle}>
                  {strings.OrderSummary}
                </Text>

                <div className={styles.summaryRow}>
                  <span className={styles.summaryLabel}>
                    {strings.ItemsCount}
                  </span>
                  <span className={styles.summaryValue}>
                    {totals.itemCount}
                  </span>
                </div>

                <div className={styles.summaryRow}>
                  <span className={styles.summaryLabel}>
                    {strings.ConfiguredCount}
                  </span>
                  <span className={styles.summaryValue}>
                    {totals.readyCount} / {totals.itemCount}
                  </span>
                </div>

                {totals.maxDeliveryDays > 0 && (<div className={styles.summaryRow}>
                    <span className={styles.summaryLabel}>
                      {strings.EstimatedDelivery}
                    </span>
                    <span className={styles.summaryValue}>
                      {totals.maxDeliveryDays} {strings.Days}
                    </span>
                  </div>)}

                <div className={`${styles.summaryRow} ${styles.summaryTotal}`}>
                  <span className={styles.summaryTotalLabel}>
                    {strings.Total}
                  </span>
                  <span className={styles.summaryTotalValue}>
                    {totals.subtotal === 0
                    ? strings.PriceFreeLabel
                    : `USD ${totals.subtotal.toFixed(2)}`}
                  </span>
                </div>
              </div>)}

            <div className={styles.cartFooter}>
              <DefaultButton text={strings.ContinueShopping} iconProps={{ iconName: "Back" }} onClick={onDismiss}/>
              <div className={styles.footerActions}>
                {cartItems.length > 0 && (<PrimaryButton text={isSubmitting
                    ? strings.Processing
                    : !allReady
                        ? strings.ConfigureAllFirst
                        : strings.Checkout} iconProps={{ iconName: allReady ? "Checkout" : "Settings" }} onClick={handleCheckoutClick} disabled={!allReady || isSubmitting} className={styles.checkoutButton}/>)}
              </div>
            </div>
          </div>)}
      </Panel>

      <Dialog hidden={!showConfirmDialog} onDismiss={() => setShowConfirmDialog(false)} dialogContentProps={{
            type: DialogType.normal,
            title: strings.RemoveFromCartTitle,
        }}>
        <div className={styles.deleteConfirmDialog}>
          <Text>{strings.RemoveFromCartMessage}</Text>
          {deleteIndex !== null && cartItems[deleteIndex] && (<div className={styles.deleteItemName}>
              {cartItems[deleteIndex].item.name}
            </div>)}
        </div>
        <DialogFooter>
          <PrimaryButton text={strings.Remove} onClick={confirmRemove}/>
          <DefaultButton text={strings.Cancel} onClick={() => setShowConfirmDialog(false)}/>
        </DialogFooter>
      </Dialog>

      <Dialog hidden={!showCheckoutConfirm} onDismiss={() => setShowCheckoutConfirm(false)} dialogContentProps={{
            type: DialogType.normal,
            title: strings.ConfirmCheckoutTitle,
            subText: strings.ConfirmCheckoutMessage,
        }}>
        <div className={styles.confirmationContent}>
          <ul className={styles.confirmationList}>
            {cartItems.map((entry, index) => (<li key={index} className={styles.confirmationItem}>
                <div className={styles.confirmationIcon}>
                  <Icon iconName={getSafeIconName(entry.item.iconName, "CubeShape")}/>
                </div>
                <Text>{entry.item.name}</Text>
              </li>))}
          </ul>
          <Text variant="small" styles={{ root: { color: "#605e5c" } }}>
            {strings.CheckoutNote}
          </Text>
        </div>
        <DialogFooter>
          <PrimaryButton text={strings.SubmitRequests} onClick={confirmCheckout}/>
          <DefaultButton text={strings.Cancel} onClick={() => setShowCheckoutConfirm(false)}/>
        </DialogFooter>
      </Dialog>
    </>);
};
export default CartPanel;
