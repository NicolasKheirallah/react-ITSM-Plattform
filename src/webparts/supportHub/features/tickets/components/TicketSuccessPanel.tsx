import * as React from "react";
import { Icon, PrimaryButton, DefaultButton } from "@fluentui/react";
import * as strings from "SupportHubWebPartStrings";
import styles from "../TicketPanel.module.scss";
import { ITicket } from "../../../data/models";
export interface ITicketSuccessPanelProps {
    ticket: ITicket | null;
    onViewTicket: () => void;
    onClose: () => void;
}
export const TicketSuccessPanel: React.FC<ITicketSuccessPanelProps> = ({ ticket, onViewTicket, onClose, }) => {
    return (<div className={styles.successPanel}>
      <div className={styles.successIcon}>
        <Icon iconName="CheckMark"/>
      </div>
      <div className={styles.successTitle}>
        {strings.TicketCreatedSuccessTitle || "Ticket Created Successfully"}
      </div>
      <div className={styles.successMessage}>
        {strings.TicketCreatedSuccessMessage ||
            "Your ticket has been created. A support agent will review it shortly."}
      </div>

      {ticket && (<div className={styles.successTicketNumber}>
          <Icon iconName="Ticket"/>
          <span>{ticket.ticketNumber}</span>
        </div>)}

      <div className={styles.successActions}>
        <PrimaryButton text={strings.ViewTicket || "View Ticket"} onClick={onViewTicket}/>
        <DefaultButton text={strings.Close} onClick={onClose}/>
      </div>
    </div>);
};
