import * as React from "react";
import styles from "./CatalogItemCardSkeleton.module.scss";
export const CatalogItemCardSkeleton: React.FC = () => {
    return (<div className={styles.card}>
      <div className={styles.header}>
        <div className={styles.iconSkeleton}/>
        <div className={styles.titleSection}>
          <div className={styles.titleSkeleton}/>
          <div className={styles.tagSkeleton}/>
        </div>
      </div>
      <div className={styles.body}>
        <div className={styles.descriptionSkeleton}/>
        <div className={styles.descriptionSkeletonShort}/>
        <div className={styles.metaSkeleton}/>
      </div>
      <div className={styles.footer}>
        <div className={styles.priceSkeleton}/>
        <div className={styles.buttonSkeleton}/>
      </div>
    </div>);
};
export default CatalogItemCardSkeleton;
