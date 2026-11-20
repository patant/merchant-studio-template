import Link from 'next/link'

export default function NotFound() {
  return (
    <>
      <h1>Not found</h1>
      <p>This page does not exist, or the product is no longer for sale.</p>
      <p>
        <Link href="/">Back to the shop</Link>
      </p>
    </>
  )
}
