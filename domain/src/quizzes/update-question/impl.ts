import { Service, createBaseService } from '@dija/gormic-service-kit-domain';
import { CreateItem, DeleteItem, GetItem, Link, UpdateItem } from '@dija/taj-data-services';
import { UID_SCHEMA } from '../../config.js';
import { QuizQuestionE } from '../../entities/QuizQuestion.js';
import { Def, serviceName } from './def.js';

export const createService = (
    context: {},
    depends: {
        tajData: {
            updateItem: Service<UpdateItem>;
            link: Service<Link>;
            getItem: Service<GetItem>;
            deleteItem: Service<DeleteItem>;
            createItem: Service<CreateItem>;
        };
    },
) =>
    createBaseService<Def>(serviceName, ["uid"], async (params, scope, errorout, warn) => {
        const props: Partial<QuizQuestionE['data']> = {};
        if (params.order !== undefined) {
            props.order = params.order;
        }
        if (params.answer !== undefined) {
            props.answer = params.answer;
        }
        if (params.hintUsed !== undefined) {
            props.hintUsed = params.hintUsed;
        }
        if (params.skipped !== undefined) {
            props.skipped = params.skipped;
        }
        if (params.answeredAt !== undefined) {
            props.answeredAt = params.answeredAt;
        }
        if (params.result !== undefined) {
            props.result = params.result;
        }
        console.log(props, ">>>>")
        if(Object.keys(props).length === 0){ 
            throw errorout({
                code: 'NoChanges'
            })
        }


        await depends.tajData.updateItem(
            {
                pk: UID_SCHEMA.quizQuestions.parse(params.uid),
                props,
            },
            scope,
        );

        return {
            success: true
        }
    });
