import { apiGet } from '../../../app/apiClient'

export type DbTableRow = {
  table_name: string
  table_comment?: string | null
  estimated_rows?: number | string
  table_group?: string
}

export type DbColumnRow = {
  ordinal_position: number
  column_name: string
  data_type: string
  udt_name?: string
  character_maximum_length?: number | null
  numeric_precision?: number | null
  numeric_scale?: number | null
  is_nullable: string
  column_default?: string | null
  column_comment?: string | null
}

export type DbPrimaryKeyRow = {
  constraint_name: string
  column_name: string
}

export type DbForeignKeyRow = {
  constraint_name: string
  column_name: string
  foreign_table_name: string
  foreign_column_name: string
}

export type DbIndexRow = {
  indexname: string
  indexdef: string
}

export type DbStructureResponse = {
  table: {
    name: string
    comment?: string | null
  }
  columns: DbColumnRow[]
  primary_keys: DbPrimaryKeyRow[]
  foreign_keys: DbForeignKeyRow[]
  indexes: DbIndexRow[]
}

export type DbRowsResponse = {
  table: string
  limit: number
  offset: number
  total: number
  columns: string[]
  data: Record<string, unknown>[]
}

export function getDatabaseTables() {
  return apiGet<{ data: DbTableRow[] }>('/SET/database-browser/tables')
}

export function getDatabaseTableStructure(table: string) {
  return apiGet<DbStructureResponse>(`/SET/database-browser/tables/${encodeURIComponent(table)}/structure`)
}

export function getDatabaseTableRows(table: string, limit = 50, offset = 0) {
  return apiGet<DbRowsResponse>(
    `/SET/database-browser/tables/${encodeURIComponent(table)}/rows?limit=${limit}&offset=${offset}`,
  )
}
