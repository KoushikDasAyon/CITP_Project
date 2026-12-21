// Business logic for movie data: asks the data layer, returns internal models.
// The presentation layer (React) calls only these functions for movies, persons and searches.
import { backendApi, type KeywordMode, type StructuredQuery } from '../data/backendApi';
import { getPersonPhotoUrl } from '../data/tmdbApi';
import { config } from '../config';
import {
  toCastEntry, toCoPlayer, toPaged, toPersonDetails, toPersonSummary, toTitleDetails, toTitleSummary, toWordCount,
} from './mappers';
import type {
  CastEntry, CoPlayer, Paged, PersonDetails, PersonSummary, TitleDetails, TitleSummary, WordCount,
} from './models';

const size = config.listPageSize;
const sub = config.subPageSize;

export const movieService = {
  async browseTitles(page: number): Promise<Paged<TitleSummary>> {
    return toPaged(await backendApi.listTitles(page, size), toTitleSummary);
  },
  async getTitle(id: string): Promise<TitleDetails> {
    return toTitleDetails(await backendApi.getTitle(id));
  },
  async castOf(id: string, page: number): Promise<Paged<CastEntry>> {
    return toPaged(await backendApi.getCast(id, page, sub), toCastEntry);
  },
  async similarTo(id: string, page: number): Promise<Paged<TitleSummary>> {
    return toPaged(await backendApi.getSimilar(id, page, sub), toTitleSummary);
  },

  async findPersons(query: string, page: number): Promise<Paged<PersonSummary>> {
    return toPaged(await backendApi.listNames(query, page, size), toPersonSummary);
  },
  async getPerson(id: string): Promise<PersonDetails> {
    return toPersonDetails(await backendApi.getName(id));
  },
  async coPlayersOf(id: string, page: number): Promise<Paged<CoPlayer>> {
    return toPaged(await backendApi.getCoPlayers(id, page, sub), toCoPlayer);
  },
  async wordsOf(id: string, page: number): Promise<Paged<WordCount>> {
    return toPaged(await backendApi.getWords(id, page, config.wordsPageSize), toWordCount);
  },

  async searchText(q: string, page: number): Promise<Paged<TitleSummary>> {
    return toPaged(await backendApi.searchText(q, page, size), toTitleSummary);
  },
  async searchStructured(fields: StructuredQuery, page: number): Promise<Paged<TitleSummary>> {
    return toPaged(await backendApi.searchStructured(fields, page, size), toTitleSummary);
  },
  async searchKeywords(q: string, mode: KeywordMode, page: number): Promise<Paged<TitleSummary>> {
    return toPaged(await backendApi.searchKeywords(q, mode, page, size), toTitleSummary);
  },

  personPhoto: (id: string): Promise<string | null> => getPersonPhotoUrl(id),
};
