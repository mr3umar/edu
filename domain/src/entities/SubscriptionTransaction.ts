import { ItemPK, MetaData } from '@dija/taj-data-services';
import { UID_SCHEMA } from '../config.js';



export type SubscriptionTransactionE = {
    pk: ItemPK;
    data: {
        
        // identifies a specific transaction, such as the initial purchase or an individual renewal. Apple gives each transaction its own transactionId.
        // Important: store transactions in a separate table or collection. A single subscription can have many transactions, one for each renewal. Add a unique constraint on (provider, providerTransactionId) to prevent duplicate processing.
        providerTransactionId?: string;

        productId: string;
    
        // Actual transaction price details, when provided.
        price?: number;
        currency?: string; // ISO 4217, e.g. "SAR", "USD"
    };
    meta: MetaData
    links: {
    };
    childs: {
    }
};

export enum SubscriptionTransactionLinkKeys {
}

export enum SubscriptionTransactionChildsKeys {
}


export type SubscriptionTransactionM = SubscriptionTransactionE['data'] & SubscriptionTransactionE['meta'] & {
    uid: string;
    subscriptionUid: string;
};

export const mapSubscriptionTransaction = (item: SubscriptionTransactionE) => {

    const map: SubscriptionTransactionM = {
        ...item.data,
        ...item.meta,
        uid: UID_SCHEMA.subscriptionTransactions.toUid(item.pk),
        subscriptionUid: item.pk.parent?.id!,
    };

    return map;
};
