import { Transform } from 'class-transformer'
import { IsString, Length } from 'class-validator'
import { trimString } from '../common/trim-string.transform.js'
import { ListPostsQuery } from './list-posts.query.js'

export const SEARCH_QUERY_MAX_LENGTH = 100

export class SearchPostsQuery extends ListPostsQuery {
  @Transform(trimString)
  @Length(1, SEARCH_QUERY_MAX_LENGTH)
  @IsString()
  q: string
}
