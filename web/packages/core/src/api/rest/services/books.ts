import type { ArchiveBook, DeleteMyBook, GetBook, GetPageAnalysis, ListMyBooks, SaveBookReadingPosition, UpdateBook } from '../../../domain';
import { createRestService } from '../createRestService';

export const listMyBooks = createRestService<ListMyBooks>('listMyBooks', (params) => {

  return {
    method: 'POST',
    path: `/api/listMyBooks`,
    body: {
      params
    }
  };
});
export const getBook = createRestService<GetBook>('getBook', (params) => {
  
  return {
    method: 'POST',
    path: `/api/getBook`,
    body: {
      params
    }
  };
});
export const getPageAnalysis = createRestService<GetPageAnalysis>('getPageAnalysis', (params) => {
  
  return {
    method: 'POST',
    path: `/api/getPageAnalysis`,
    body: {
      params
    }
  };
});
export const deleteMyBook = createRestService<DeleteMyBook>('deleteMyBook', (params) => {

  return {
    method: 'POST',
    path: `/api/deleteMyBook`,
    body: {
      params
    }
  };
});

// Renames a book (and only that, here). `NoChanges` (the same title) isn't an error to the user.
export const updateBook = createRestService<UpdateBook>('updateBook', (params) => ({
  method: 'POST',
  path: `/api/updateBook`,
  body: { params },
}));

// Remove, as the app offers it: the book is archived (restoreBook can bring
// it back; deleting for good may come later as its own option).
export const archiveBook = createRestService<ArchiveBook>('archiveBook', (params) => ({
  method: 'POST',
  path: `/api/archiveBook`,
  body: { params },
}));

// Where the learner is in a book (api/readingPosition.ts saves it as they read).
export const saveBookReadingPosition = createRestService<SaveBookReadingPosition>('saveBookReadingPosition', (params) => ({
  method: 'POST',
  path: `/api/saveBookReadingPosition`,
  body: { params },
}));
