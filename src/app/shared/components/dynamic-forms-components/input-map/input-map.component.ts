import {
  AfterViewInit,
  ChangeDetectionStrategy,
  Component,
  EventEmitter,
  forwardRef,
  Input,
  OnChanges,
  OnDestroy,
  OnInit,
  Output,
} from '@angular/core';
import {ControlValueAccessor, NG_VALUE_ACCESSOR, UntypedFormGroup,} from '@angular/forms';
import {FieldConfig, FieldType} from '../field.interface';
import type * as Leaflet from "leaflet";
import {eaPinIcon, eaTileLayer} from "../../../helpers/ea-map";

@Component({
    selector: 'app-input-map',
    changeDetection: ChangeDetectionStrategy.OnPush,
    providers: [
        {
            provide: NG_VALUE_ACCESSOR,
            useExisting: forwardRef(() => InputMapComponent),
            multi: true,
        },
    ],
    template: `
    <div class="ea-field">
      @if (field?.label) { <span class="ea-field-label">{{ field.label }}</span> }
      <div class="map"><div class="canvas" [id]="mapId"></div></div>
      <span class="ea-field-note">{{ field?.hint || 'Click the map or drag the pin to set the location.' }}</span>
    </div>
  `,
    // host: {'class': 'col-md-6'},
    styles: [`.map { height: 220px; width: 100%; border-radius: var(--r-inner); overflow: hidden; border: 1px solid var(--glass-border); } .canvas, .leaflet-container { height: 100%; width: 100%; }`],
    standalone: false
})
export class InputMapComponent implements OnInit, AfterViewInit, OnDestroy, ControlValueAccessor, OnChanges {
  @Input() field!: FieldConfig;
  @Input() group: UntypedFormGroup = new UntypedFormGroup({});
  @Output() fieldValue = new EventEmitter();
  value: any;
  disabled = false;

  // @HostBinding('class') rowClass = 'col-md-6';
  constructor() {
  }

  onChange: any = () => {
  };

  onTouched: any = () => {
  };

  settingValue($event: any): void {
    this.value = $event;
    // if(this.field.key){
    //   this.group.controls[this.field.key].setValue(this.value)
    // }
    this.onChange(this.value);
  }

  writeValue(value: any): void {
    if (value !== undefined) {
      this.fieldChange(value);
    }
  }


  registerOnChange(onChange: any): void {
    this.onChange = onChange;
  }

  registerOnTouched(onTouched: any): void {
    this.onTouched = onTouched;
  }

  setDisabledState?(isDisabled: boolean): void {
    this.disabled = isDisabled;
  }

  mapId = `map-${(this.field?.key || 'default')}-${Date.now()}`;
  private L: typeof Leaflet | null = null;
  private map: Leaflet.Map | null = null;
  private marker: Leaflet.Marker | null = null;

  ngOnInit() {
    // Map init deferred to ngAfterViewInit when DOM is ready
  }

  async ngAfterViewInit() {
    const mod = await import('leaflet');
    this.L = ((mod as any).default ?? mod) as typeof Leaflet;
    setTimeout(() => this.initializeMap(), 0);
  }

  private initializeMap() {
    const container = document.getElementById(this.mapId);
    if (!container || !this.L) return;
    const L = this.L;

    const rawValue = this.group.get(this.field?.key)?.value;
    let lat: number | null = null;
    let lng: number | null = null;
    if (rawValue) {
      if (typeof rawValue === 'object' && 'lat' in rawValue && 'lng' in rawValue) {
        lat = Number(rawValue.lat);
        lng = Number(rawValue.lng);
      } else if (typeof rawValue === 'string') {
        try {
          const parsed = JSON.parse(rawValue);
          lat = parsed?.lat ?? null;
          lng = parsed?.lng ?? null;
        } catch { /* ignore */ }
      }
    }
    const that = this;
    this.map = L.map(this.mapId).setView([lat ?? -6.161184, lng ?? 35.745426], 10);

    eaTileLayer(L).addTo(this.map);

    this.map.on('click', (e: Leaflet.LeafletMouseEvent) => {
      that.addOrUpdateMarker(e.latlng.lat, e.latlng.lng);
    });

    this.map.locate({ setView: false, maxZoom: 16 });

    if (lat != null && lng != null && Number.isFinite(lat) && Number.isFinite(lng)) {
      this.addOrUpdateMarker(lat, lng);
      this.map.setView([lat, lng], 20);
    } else {
      this.map.on('locationfound', (e: Leaflet.LocationEvent) => {
        this.map!.setView(e.latlng, 20);
        this.addOrUpdateMarker(e.latlng.lat, e.latlng.lng);
      });
      this.map.on('locationerror', () => {
        this.map!.setView([-6.161184, 35.745426], 10);
        this.addOrUpdateMarker(-6.161184, 35.745426);
      });
    }
  }

  private addOrUpdateMarker(lat: number, lng: number) {
    if (!this.map || !this.L) return;
    const L = this.L;
    const position: [number, number] = [lat, lng];
    if (this.marker) {
      this.marker.setLatLng(position);
    } else {
      this.marker = L.marker(position, { draggable: true, icon: eaPinIcon(L) })
        .addTo(this.map)
        .bindPopup('Drag the pin to adjust the location');
      this.marker.on('dragend', (e: Leaflet.DragEndEvent) => {
        const pos = (e.target as Leaflet.Marker).getLatLng();
        this.setFormData({ target: { _latlng: pos } });
      });
    }
    this.map.panTo(position);
    this.setFormData({ target: { _latlng: { lat, lng } } });
  }

  ngOnDestroy() {
    if (this.map) {
      this.map.remove();
      this.map = null;
      this.marker = null;
    }
  }

  ngOnChanges() {
    if (this.field?.disabled) {
      this.group.controls[this.field.key as string].disable();
    }
  }

  setFormData(e: any) {
    this.group.get(this.field.key).setValue({lat: e.target._latlng.lat, lng: e.target._latlng.lng});
    this.fieldValue.emit({
      value: {lat: e.target._latlng.lat, lng: e.target._latlng.lng},
      field: this.field,
      object: {}
    });

  }

  fieldChange(v: any = null) {
    let value = v?.target?.value;
    // if (this.field.inputType == 'number') {
    //   value = parseFloat(value.replace(/,/g, ''));
    // }
    // if (this.field.key) this.group.controls[this.field.key].setValue(value);
    let formatedValue = value;
    if (this.field.type == FieldType.input && this.field.inputType == 'number') {
      formatedValue = parseFloat(value?.replace(/,/g, ''));
    }
    this.fieldValue.emit({value: formatedValue, field: this.field, object: {}});
  }
}
