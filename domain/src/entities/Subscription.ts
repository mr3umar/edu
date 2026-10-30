import { ItemPK, MetaData } from '@dija/taj-data-services';
import { UID_SCHEMA } from '../config.js';
import { mapSubscriptionPeriod, SubscriptionPeriodE, SubscriptionPeriodM } from './SubscriptionPeriod.js';
import { mapSubscriptionTransaction, SubscriptionTransactionE, SubscriptionTransactionM } from './SubscriptionTransaction.js';


type SubscriptionProvider = "apple" | "google" | "manual";

type SubscriptionStatus =
  | "active"
  | "grace_period"
  | "billing_retry" // Renewal payment fails and billing retry begins
  | "expired" // Subscription expires without renewal
  | "revoked" // Apple revokes the entitlement
//   One nuance: cancellation of auto-renewal does not mean the subscription is immediately expired. Keep it active while the paid entitlement remains valid, and represent cancellation separately with autoRenewEnabled: false.


type SubscriptionChangeType = "upgrade" | "downgrade";

export type SubscriptionE = {
    pk: ItemPK;
    data: {
        
        /*
        Allow a user account to have multiple historical subscription records.
        Prevent overlapping subscriptions from granting duplicate credits.
        Before starting a new purchase, check whether the account already has an active entitlement.
        Let the user switch providers when the existing entitlement expires, or provide a clearly defined migration process.
        */
        provider: SubscriptionProvider;

        // identifies the subscription relationship with the provider. For Apple auto-renewable subscriptions, use the originalTransactionId as the subscription-chain identifier.
        providerSubscriptionId?: string;
    
        status: SubscriptionStatus;
    
        /** Optional scheduled plan change, such as a downgrade. 
         * Flow
            1. User selects Basic while currently subscribed to Pro.
            2. Your app initiates the plan change through StoreKit.
            3. Apple confirms the preference change.
            4. Your backend receives the updated verified subscription information.
            5. Save pendingPlanChange on your subscription record.
            6. At renewal, verify the new transaction and then apply the new plan.
        */
        pendingChange?: {
            planId: string;
            type: SubscriptionChangeType;
            effectiveAt: Date;
        };
    
        /** Whether the subscription is set to renew. */
        // Do you create a new subscription record on every renewal?
        // No. For a normal auto-renewal, keep the same subscription record and create a new transaction record for the renewal.
        // 
        // Don't store a pending change just because the user selected a product. Store it when Apple confirms that the change has been scheduled.
        autoRenewEnabled: boolean;
    };
    meta: MetaData
    links: {
        user: ItemPK
    };
    childs: {
        periods: SubscriptionPeriodE[];
        transactions: SubscriptionTransactionE[];
    }
};

/*
Example:
Subscription record — unchanged ID
Internal ID: sub_123
Apple original transaction: 100001
Current period dates and status are updated as needed.
One subscription, multiple transactions:
Initial purchase
Transaction 100001
First renewal
Transaction 100002
Second renewal
Transaction 100003

What about upgrades, downgrades and resubscriptions?
- Normal renewal: same subscription record, new transaction record.
- Upgrade or downgrade within the same Apple subscription group: generally the same subscription chain; update the current plan according to the verified effective transaction.
- Resubscription after expiration: Apple may retain the same original transaction ID for the same subscription chain. Reuse the subscription record if it represents that chain, rather than automatically creating a new one.
- A genuinely separate subscription chain: create a separate subscription record.

*/
export enum SubscriptionLinkKeys {
    user = 'user'
}

export enum SubscriptionChildsKeys {
    periods = 'periods',
    transactions = 'transactions',
}


export type SubscriptionM = SubscriptionE['data'] & SubscriptionE['meta'] & {
    uid: string;
    periods: SubscriptionPeriodM[];
    transactions: SubscriptionTransactionM[];
};

export const mapSubscription = (item: SubscriptionE) => {

    const periods = (item.childs?.periods ?? []).map(mapSubscriptionPeriod)
    const transactions = (item.childs?.transactions ?? []).map(mapSubscriptionTransaction)

    const map: SubscriptionM = {
        ...item.data,
        ...item.meta,
        uid: UID_SCHEMA.subscriptions.toUid(item.pk),
        periods,
        transactions,
    };

    return map;
};
