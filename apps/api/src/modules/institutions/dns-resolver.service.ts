import { Injectable } from '@nestjs/common';
import dns from 'dns';

@Injectable()
export class DnsResolverService {
  /**
   * Resolves DNS TXT records for a given hostname using Node's dns.promises.resolveTxt.
   * Returns an array of records, where each record is an array of string chunks.
   */
  async resolveTxt(hostname: string): Promise<string[][]> {
    return dns.promises.resolveTxt(hostname);
  }
}
