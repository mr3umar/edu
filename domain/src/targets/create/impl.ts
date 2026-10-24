import { Service, createBaseService } from '@dija/gormic-service-kit-domain';
import { CreateItem, GetLinkedItems, GetLinks, Link } from '@dija/taj-data-services';
import { DATA_SCHEMA, UID_SCHEMA } from '../../config.js';
import { BookChildsKeys, BookE } from '../../entities/Book.js';
import { Def, serviceName } from './def.js';
import { PageE } from '../../entities/Page.js';
import { SectionE } from '../../entities/Section.js';
import { TargetE, TargetLinkKeys } from '../../entities/Target.js';

export const createService = (
    context: {},
    depends: {
        tajData: {
            getLinks: Service<GetLinks>;
            getLinkedItems: Service<GetLinkedItems>;
            createItem: Service<CreateItem>;
            link: Service<Link>;
        };
    },
) =>
    createBaseService<Def>(serviceName, ["type", "timeZone", "profileUid"], async (params, scope, errorout, warn) => {

        if(params.type == "book" && !params.bookUid) {
            throw errorout({
                code: 'PARAM_MISSING'
            })
        }
        const data: TargetE['data'] = {
            type: params.type,
            fromPageIndex: params.fromPageIndex,
            toPageIndex: params.toPageIndex,
            duration: params.duration,
            startAt: params.startAt,
            dueAt: params.dueAt,
            timeZone: params.timeZone,
        };

        const {pk} = UID_SCHEMA.targets.generate()
        pk.pid = params.profileUid

        await depends.tajData.createItem(
            {
                pk,
                data,
            },
            scope,
        );
        
        if(params.type == "book") {
            await depends.tajData.link({
                aPK: pk,
                bPK: UID_SCHEMA.books.parse(params.bookUid!),
                linkId: DATA_SCHEMA.links.target_book,
                bKey: TargetLinkKeys.book,
            }, scope)
        }
        
        return {
            uid: `${params.profileUid}:${pk.id}`,
        };
    });
