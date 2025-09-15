export function isValidUUID(uuid: string): boolean {
  const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
  return uuidRegex.test(uuid)
}

export function validateUUIDs(uuids: string[]): string[] {
  return uuids.filter(uuid => !isValidUUID(uuid))
}

export function validateContentThreshold(threshold: number): string | null {
  if (typeof threshold !== 'number') {
    return 'Content threshold must be a number'
  }
  if (threshold < 0 || threshold > 100) {
    return 'Content threshold must be between 0 and 100'
  }
  return null
}