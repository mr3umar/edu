import { Service, createBaseService } from '@dija/gormic-service-kit-domain';
import { CreateItem, GetLinkedItems, GetLinks, Link } from '@dija/taj-data-services';
import { ExtractPdfBook } from '../../book-text/index.js';
import { GenerateBookStructures, GetBook, UpdateBook } from '../index.js';
import { Context } from '../../context.js';
import { CreatePageText } from '../../page-text/index.js';
import { CreatePage, UpdatePage } from '../../pages/index.js';
import { Def, serviceName } from './def.js';
import { GetUpload } from '../../uploads/index.js';
import { getUploadPythonPdfPath } from '../../functions/get-upload-path.js';
import { AnalyzePdf } from '../../python/index.js';
import { processInBatches } from '../../functions/process-in-batches.js';

export const createService = (
    context: {
        pdfToImages: Context.PdfToImages;
        extractText: Context.extractText;
    },
    depends: {
        createPage: Service<CreatePage>
        getUpload: Service<GetUpload>
        getBook: Service<GetBook>
        updateBook: Service<UpdateBook>
        createPageText: Service<CreatePageText>
        generateBookStructures: Service<GenerateBookStructures>
        updatePage: Service<UpdatePage>;
        extractPdfBook: Service<ExtractPdfBook>;
        analyzePdf: Service<AnalyzePdf>;
        tajData: {
            getLinks: Service<GetLinks>;
            getLinkedItems: Service<GetLinkedItems>;
            createItem: Service<CreateItem>;
            link: Service<Link>;
        };
    },
) =>
    createBaseService<Def>(serviceName, ["uid"], async (params, scope, errorout, warn) => {

        const filePath = getUploadPythonPdfPath(params.uid)

        const pdfRes = (await depends.analyzePdf({path: filePath, include_fingerprint: true}, scope)).data

        await depends.updateBook({
            uid: params.uid,
            title: pdfRes.metadata.title ?? undefined,
            pdfContentType: pdfRes.classification,
            pageDir: pdfRes.page_direction,
            pageDirSource: pdfRes.page_direction_source,
            textDir: pdfRes.direction,
            fingerprint: pdfRes.fingerprint ?? undefined,
        }, scope)

        await processInBatches(pdfRes.pages, 5, async (page) => {
            await depends.updatePage({
                uid: `${params.uid}/${page.page_index}`,
                pdfContentType: page.type,
                languages: page.language
            }, scope)
        })
        
        await depends.extractPdfBook({
            uid: params.uid,
        }, scope)

        await depends.generateBookStructures({
            uid: params.uid,
        }, scope)

        return {
        };
    });
