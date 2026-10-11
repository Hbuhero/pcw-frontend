import {
  AfterViewInit,
  Component,
  ElementRef,
  EventEmitter,
  Input,
  OnChanges,
  OnDestroy,
  OnInit,
  Output,
  SimpleChanges,
  ViewChild
} from '@angular/core';
import type * as Leaflet from "leaflet";
import {eaPinIcon, eaTileLayer} from '../../helpers/ea-map';

export interface LocationCoordinates {
  title: string;
  longitude: string;
  latitude: string
}

@Component({
    selector: 'app-view-map',
    templateUrl: './view-map.component.html',
    styleUrls: ['./view-map.component.scss'],
    standalone: false
})
export class ViewMapComponent implements OnInit, OnChanges, AfterViewInit, OnDestroy {

  @Input({ required: true }) mapCoordinates: LocationCoordinates[];
  @Input() isGetLocation: boolean = false
  @Input() zoomOutToCountry: boolean = false

  @Output() selectedLocation = new EventEmitter<{ lat: number, lng: number }>()

  coordinates: [number, number][] = [];
  titles: string[] = [];
  @ViewChild('mapContainer', { static: false }) mapContainer: ElementRef;
  private L: typeof Leaflet | null = null;
  private map: Leaflet.Map | null = null;
  private initialized = false;

  constructor(
  ) {

  }

  ngOnInit() {

  }

  async ngAfterViewInit(): Promise<void> {
    this.L = await import('leaflet');
    await import('leaflet-fullscreen');
    setTimeout(() => this.initializeMap(), 0);
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['mapCoordinates'] && this.initialized && this.map) {
      this.updateMap();
    }
  }

  ngOnDestroy(): void {
    if (this.map) {
      this.map.remove();
      this.map = null;
    }
  }

  private initializeMap() {
    if (!this.mapContainer?.nativeElement || !this.L) {
      return;
    }
    const L = this.L;
    this.buildCoordinates();
    if (!this.coordinates.length) {
      return;
    }

    if (this.map) {
      this.map.remove();
    }

    this.map = L.map(this.mapContainer.nativeElement).setView(
      this.zoomOutToCountry ? [-6.830373, 37.670589] : this.coordinates[0],
      this.zoomOutToCountry ? 5 : 20
    );

    eaTileLayer(L).addTo(this.map);

    (L.control as any).fullscreen({
      position: 'topright',
      title: 'Show fullscreen',
      titleCancel: 'Exit fullscreen',
    }).addTo(this.map);

    this.addMarkers();
    this.initialized = true;
  }

  private updateMap() {
    if (!this.map) return;
    this.buildCoordinates();
    this.clearMarkers();
    if (!this.coordinates.length) return;

    this.map.setView(
      this.zoomOutToCountry ? [-6.830373, 37.670589] : this.coordinates[0],
      this.zoomOutToCountry ? 5 : 20
    );
    this.addMarkers();
  }

  private buildCoordinates() {
    this.coordinates = [];
    this.titles = [];
    this.mapCoordinates?.forEach((lc) => {
      if (lc?.latitude && lc?.longitude) {
        this.coordinates.push([
          parseFloat(lc.latitude),
          parseFloat(lc.longitude),
        ]);
        this.titles.push(lc.title);
      }
    });
  }

  private addMarkers() {
    if (!this.map || !this.L) return;
    const L = this.L;
    for (let i = 0; i < this.coordinates.length; i++) {
      L.marker(this.coordinates[i], {icon: eaPinIcon(L)}).addTo(this.map)
        .bindPopup(this.titles[i])
        .openPopup();
    }
  }

  private clearMarkers() {
    if (!this.map || !this.L) return;
    const L = this.L;
    this.map.eachLayer((layer: any) => {
      if (layer instanceof L.Marker) {
        this.map?.removeLayer(layer);
      }
    });
  }
}
