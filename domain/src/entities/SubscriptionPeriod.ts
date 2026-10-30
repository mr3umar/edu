import { ItemPK, MetaData } from '@dija/taj-data-services';
import { UID_SCHEMA } from '../config.js';
import { DateTime } from '../types.js';

type PeriodStatus =
  | "scheduled"
  | "active"
  | "completed"
  | "superseded" // when a user upgrades from Basic to Pro, the old period becomes superseded


export type SubscriptionPeriodE = {
    pk: ItemPK;
    data: {
        
        /** Verified subscription billing period from the provider. */
        // Apple's App Store Server API returns date fields such as purchaseDate and expiresDate as Unix timestamps in milliseconds, not JavaScript ISO date strings.
        // const currentPeriodStart = new Date(tx.purchaseDate);
        // const currentPeriodEnd = new Date(tx.expiresDate!);

        startsAt: DateTime;

        /*
            so renew will extend currentPeriodEnd?
            Yes. On a successful renewal, update currentPeriodEnd on the existing subscription record using Apple's verified renewal transaction dates.
        */
        endsAt: DateTime;
    
        status: PeriodStatus;
    };
    meta: MetaData
    links: {
        plan: ItemPK
    };
    childs: {
    }
};

export enum SubscriptionPeriodLinkKeys {
    plan = 'plan'
}

export enum SubscriptionPeriodChildsKeys {
}


export type SubscriptionPeriodM = SubscriptionPeriodE['data'] & SubscriptionPeriodE['meta'] & {
    uid: string;
    subscriptionUid: string;
    planUid: string;
};

export const mapSubscriptionPeriod = (item: SubscriptionPeriodE) => {

    const map: SubscriptionPeriodM = {
        ...item.data,
        ...item.meta,
        uid: UID_SCHEMA.subscriptionPeriods.toUid(item.pk),
        subscriptionUid: item.pk.parent?.id!,
        planUid: item.links.plan?.id!,
    };

    return map;
};
