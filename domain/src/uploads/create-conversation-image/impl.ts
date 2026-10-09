import { Service, createBaseService } from '@dija/gormic-service-kit-domain';
import { CreateItem, GetLinkedItems, GetLinks, Link } from '@dija/taj-data-services';
import { DATA_SCHEMA, UID_SCHEMA } from '../../config.js';
import { BookE } from '../../entities/Book.js';
import { Def, serviceName } from './def.js';
import { PageE } from '../../entities/Page.js';
import { UploadE, UploadLinkKeys } from '../../entities/Upload.js';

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
    createBaseService<Def>(serviceName, ["fileName", "conversationUid"], async (params, scope, errorout, warn) => {
        
        const data: UploadE['data'] = {
            fileName: params.fileName,
            type: "conv-image",
        };

        const {pk} = UID_SCHEMA.uploads.generate()

        await depends.tajData.createItem(
            {
                pk,
                data,
            },
            scope,
        );

        await depends.tajData.link({
            aPK: pk,
            bPK: UID_SCHEMA.conversations.parse(params.conversationUid),
            linkId: DATA_SCHEMA.links.upload_conversation,
            bKey: UploadLinkKeys.conversation,
        }, scope)
        
        return {
            uid: UID_SCHEMA.uploads.toUid(pk),
        };
    });
