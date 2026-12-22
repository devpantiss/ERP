export type Enrollment = { studentId: string; courseId: string; batchId: string }
export type Certificate = Enrollment & { certificateNumber: string; issuedOn: string; url: string }

function bytes(value: string) {
  return Uint8Array.from(atob(value.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0))
}

export async function verifyCertificate(token: string, enrollment: Enrollment, publicKey: string): Promise<Certificate> {
  const [body, signature] = token.split('.')
  if (token.length > 8192 || !/^[\w-]+\.[\w-]+$/.test(token)) throw new Error('Invalid link')
  const key = await crypto.subtle.importKey('spki', bytes(publicKey), 'Ed25519', false, ['verify'])
  const payload = bytes(body)
  if (!await crypto.subtle.verify('Ed25519', key, bytes(signature), payload)) throw new Error('Invalid signature')

  const certificate = JSON.parse(new TextDecoder().decode(payload))
  const { studentId, batchId, courseId, certificateNumber, issuedOn, url } = certificate
  if (studentId !== enrollment.studentId || batchId !== enrollment.batchId || courseId !== enrollment.courseId ||
    typeof certificateNumber !== 'string' || !certificateNumber.trim() || typeof url !== 'string' ||
    new URL(url).protocol !== 'https:' || !/^\d{4}-\d{2}-\d{2}$/.test(issuedOn) ||
    new Date(issuedOn).toISOString().slice(0, 10) !== issuedOn) throw new Error('Invalid certificate')
  return certificate
}
