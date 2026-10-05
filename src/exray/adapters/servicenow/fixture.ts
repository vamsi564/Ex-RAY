import type {SnapshotContext} from '../types';
import type {ServiceNowSchemaInput} from './types';

/** ILLUSTRATIVE caller-supplied context for the fixture (owned by the caller, not the adapter). */
export const serviceNowSchemaContextFixture: SnapshotContext = {
  snapshotId: 'snap-fictional-sn-001',
  scopeId: 'scope-fictional-sn',
  capturedAt: '2026-10-05T00:00:00Z',
};

/**
 * ILLUSTRATIVE / PROTOTYPE FICTION. Invented custom-table names and invented
 * sys_ids in the shape of exported rows. Not customer data and not a real
 * instance.
 */
export const serviceNowSchemaFixture: ServiceNowSchemaInput = {
  tables: [
    {sys_id: 'f0000000000000000000000000000001', name: 'u_fict_asset', label: 'Fictional Asset'},
    {
      sys_id: 'f0000000000000000000000000000002',
      name: 'u_fict_server',
      label: 'Fictional Server',
      super_class: {value: 'f0000000000000000000000000000001', link: 'fictional://not-a-real-link'},
    },
  ],
  dictionary: [
    {sys_id: 'f1000000000000000000000000000001', name: 'u_fict_asset', element: 'u_tag', column_label: 'Tag'},
    {sys_id: 'f1000000000000000000000000000002', name: 'u_fict_asset', element: 'u_owner_note'},
    {sys_id: 'f1000000000000000000000000000003', name: 'u_fict_server', element: 'u_hostname', column_label: 'Hostname'},
    {sys_id: 'f1000000000000000000000000000004', name: 'u_fict_server', element: ''},
  ],
};
