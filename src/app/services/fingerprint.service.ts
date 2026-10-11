import { Injectable } from '@angular/core';
import FingerprintJS from '@fingerprintjs/fingerprintjs';

@Injectable({
  providedIn: 'root',
})
export class FingerprintService {
  private visitorId?: string;

  private fpPromise = FingerprintJS.load();

  async getVisitorId(): Promise<string> {
    // Return cached value if already generated
    if (this.visitorId) {
      return this.visitorId;
    }

    const fp = await this.fpPromise;

    const result = await fp.get();

    this.visitorId = result.visitorId;

    return this.visitorId;
  }
}