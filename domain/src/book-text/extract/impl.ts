import { Service, createBaseService } from '@dija/gormic-service-kit-domain';
import { GetItem } from '@dija/taj-data-services';
import { Def, serviceName } from './def.js';
import { UID_SCHEMA } from '../../config.js';
import { BookTextE, mapBookText } from '../../entities/BookText.js';
import { PageId } from '../../entities/Page.js';
import { GetBook } from '../../books/index.js';
import { CreatePageText } from '../../page-text/index.js';
import { UpdatePage } from '../../pages/index.js';
import { Context } from '../../context.js';
import { ExtractPdf } from '../../python/index.js';
import { getUploadPythonPdfPath } from '../../functions/get-upload-path.js';
import { processInBatches } from '../../functions/process-in-batches.js';
import { OcrPages } from '../../python/ocr-pages/index.js';

export const createService = (
    context: {

            extractText: Context.extractText;
    },
    depends: {
        tajData: {
            getItem: Service<GetItem>;
        };
        getBook: Service<GetBook>;
        updatePage: Service<UpdatePage>;
        extractPdf: Service<ExtractPdf>;
        ocrPages: Service<OcrPages>;
        createPageText: Service<CreatePageText>;
    },
) =>
    createBaseService<Def>(serviceName, ['uid'], async (params, scope, errorout, warn) => {
        
        const book = (await depends.getBook({
            uid: params.uid
        }, scope)).data.item


        const filePath = getUploadPythonPdfPath(params.uid)

        const extract = async () => {
            const res = await depends.extractPdf({
                path: filePath,
                pages: book.pages.filter(p => p.pdfContentType == "text").map(p => ({
                    page_index: p.index,
                    language: p.languages
                }))
            }, scope)

            await processInBatches(res.data.pages, 5, async (page) => {

                await depends.createPageText({
                    bookUid: params.uid,
                    pageIndex: page.page_index,
                    text: page.text
                }, scope) 

                await depends.updatePage({
                    uid: PageId.toUid(params.uid, page.page_index),
                    textExtracted: true,
                }, scope)

                console.log(`Text extracted of page ${page.page_index}, bookUid: ${book.uid}`)
            })
        }
        const ocr = async () => {

            const res = await depends.ocrPages({
                path: filePath,
                page_indexes: book.pages.filter(p => p.pdfContentType == "scanned").map(p => p.index)
            }, scope)

            await processInBatches(res.data.pages, 5, async (page) => {

                await depends.createPageText({
                    bookUid: params.uid,
                    pageIndex: page.page_index,
                    text: page.text
                }, scope) 

                await depends.updatePage({
                    uid: PageId.toUid(params.uid, page.page_index),
                    textExtracted: true,
                }, scope)

                console.log(`Text extracted of page ${page.page_index}, bookUid: ${book.uid} (ocr)`)
            })
        }

        const [] = await Promise.all([
            extract(),
            ocr()
        ])

        // if(book.pdfContentType == "text") {

        //     const pagesCount = book.pagesCount ?? book.pages?.length
        //     if(!pagesCount){
        //         throw errorout({
        //             code: 'Unkown',
        //             description: `pages count of book ${params.uid} not defined.`
        //         })
        //     }

        //     const filePath = getUploadPythonPdfPath(params.uid)
        //     const extractedPages = (await depends.extractPdf({
        //         path: filePath,
        //         // TODo: indexes with langauges
        //     }, scope)).data.pages

        //     for(let i=0; i<pagesCount; i++) {

        //         await depends.createPageText({
        //             bookUid: params.uid,
        //             pageIndex: i,
        //             text: extractedPages[i].text
        //         }, scope) 

        //         await depends.updatePage({
        //             uid: PageId.toUid(params.uid, i),
        //             textExtracted: true,
        //         }, scope)

        //         console.log(`Text extracted of page ${i}, bookUid: ${book.uid}`)
        //     }

        // }
        // else if(book.pdfContentType == "scanned") {
        //     for(const page of book.pages){

        //         if(page.index > 50) {
        //             console.warn(`Scanned pdf exceed the max pages limit`)
        //             await depends.updatePage({
        //                 uid: PageId.toUid(params.uid, page.index),
        //                 textExtracted: false,
        //             }, scope)
        //             continue;
        //         }
        //         try {
        //             const text = await context.extractText(scope, params.uid, page.index)
        //             await depends.createPageText({
        //                 bookUid: params.uid,
        //                 pageIndex: page.index,
        //                 text
        //             }, scope) 

        //             await depends.updatePage({
        //                 uid: PageId.toUid(params.uid, page.index),
        //                 textExtracted: true,
        //             }, scope)

        //             console.log(`Text extracted of page ${page.index}, bookUid: ${book.uid}`)
        //         }  
        //         catch(err) {
        //             await depends.createPageText({
        //                 bookUid: params.uid,
        //                 pageIndex: page.index,
        //                 text: ""
        //             }, scope) 
        //             await depends.updatePage({
        //                 uid: PageId.toUid(params.uid, page.index),
        //                 textExtracted: false,
        //             }, scope)
        //             console.error(`Cannot extract text of page ${page.index}, bookUid: ${book.uid}`)
        //         }
        //     }
        // }
        // else {
        //     throw new Error(`Unsupported pdf content type: ${book.pdfContentType}`)
        // }
                
        return {
            success: true,
        };
    });
