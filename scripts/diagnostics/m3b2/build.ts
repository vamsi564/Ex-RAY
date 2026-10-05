// Runs the real M3-B1 adapter through the shared executor on the shipped
// fictional fixture and derives the inspection view model from the result.
import {executeAdapter} from '../../../src/exray/adapters';
import {
  serviceNowSchemaAdapter,
  serviceNowSchemaContextFixture,
  serviceNowSchemaFixture,
} from '../../../src/exray/adapters/servicenow';
import {buildInspectionViewModel} from './viewModel';
import {renderInspectionPages} from './render';
import {renderComparisonSheet, renderConceptPages} from './concepts';

export {renderComparisonSheet};

export function buildConceptPages() {
  return renderConceptPages(buildFixtureViewModel());
}

export function buildFixtureViewModel() {
  const result = executeAdapter(serviceNowSchemaAdapter, serviceNowSchemaFixture, serviceNowSchemaContextFixture);
  return buildInspectionViewModel(serviceNowSchemaFixture, result);
}

export function buildFixturePages() {
  return renderInspectionPages(buildFixtureViewModel());
}
