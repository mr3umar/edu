import { GetItem } from '@dija/taj-data-services';
import { Service, createBaseService } from '@dija/gormic-service-kit-domain';
import { UID_SCHEMA } from '../../config.js';
import { Def, serviceName } from './def.js';
import { BookE, mapBook } from '../../entities/Book.js';
import { Context } from '../../context.js';
import { getUploadPythonPdfPath } from '../../functions/get-upload-path.js';

export const createService = (
    context: {
        fetch: Context.Fetch
    },
    depends: {
        tajData: {
            getItem: Service<GetItem>;
        };
    },
) =>
    createBaseService<Def>(serviceName, ['path'], async (params, scope, errorout, warn) => {

        const response = await context.fetch<any>({
            url: "http://localhost:8000",
            path: "/ocr-pages",
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(params),
            timeout: 1000 * 60 * 10
        });

        if(!response?.statusCode || response.statusCode < 200 || response.statusCode > 299) {
            console.error(response)
            throw errorout({
                code: 'Unknown',
                description: `Cannot extract scanned pdf file.`
            })
        }
        
        const json = JSON.parse(response.data)
        
        return json
    });
