import { FieldPath, type Query, type QueryDocumentSnapshot } from 'firebase-admin/firestore'

export async function* queryPages<T>(query: Query<T>, pageSize: number): AsyncGenerator<QueryDocumentSnapshot<T>[]> {
  const ordered = query.orderBy(FieldPath.documentId()).limit(pageSize)
  let page = await ordered.get()
  let last = page.docs.at(-1)
  while (last) {
    yield page.docs
    page = await ordered.startAfter(last).get()
    last = page.docs.at(-1)
  }
}
