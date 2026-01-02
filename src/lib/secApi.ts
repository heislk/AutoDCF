const SEC_BASE_URL = 'https://data.sec.gov';
const USER_AGENT = 'AutoDCF/1.0 (contact@autodcf.com)';

export function formatCIK(cik: string): string {
    return cik.padStart(10, '0');
}

export async function getCompanySubmissions(cik: string) {
    const formattedCIK = formatCIK(cik);
    const response = await fetch(`${SEC_BASE_URL}/submissions/CIK${formattedCIK}.json`, {
        headers: { 'User-Agent': USER_AGENT },
    });
    if (!response.ok) throw new Error(`Failed to fetch submissions: ${response.status}`);
    return response.json();
}

export async function getCompanyFacts(cik: string) {
    const formattedCIK = formatCIK(cik);
    const response = await fetch(`${SEC_BASE_URL}/api/xbrl/companyfacts/CIK${formattedCIK}.json`, {
        headers: { 'User-Agent': USER_AGENT },
    });
    if (!response.ok) throw new Error(`Failed to fetch facts: ${response.status}`);
    return response.json();
}
