import assignmentGroups from './AssignmentGroups.json';
import assets from './Assets.json';
import assetHistory from './AssetHistory.json';
import configurationItems from './ConfigurationItems.json';
import incidentTemplates from './IncidentTemplates.json';
import kbArticles from './KnowledgeBase.json';
import kbCategories from './KBCategories.json';
import majorIncidentCommunications from './MajorIncidentCommunications.json';
import postIncidentReviews from './PostIncidentReviews.json';
import problems from './Problems.json';
import changeRequests from './ChangeRequests.json';
import serviceCatalogCategories from './ServiceCatalogCategories.json';
import serviceCatalogItems from './ServiceCatalogItems.json';
import slaDefinitions from './SlaDefinitions.json';
import tickets from './Tickets.json';
import { ASSETS_LIST_NAME, ASSET_HISTORY_LIST_NAME, ASSIGNMENT_GROUPS_LIST_NAME, CONFIGURATION_ITEMS_LIST_NAME, INCIDENT_TEMPLATES_LIST_NAME, KB_CATEGORIES_LIST_NAME, KNOWLEDGE_BASE_LIST_NAME, MIM_COMMS_LIST_NAME, PIR_LIST_NAME, PROBLEMS_LIST_NAME, CHANGE_REQUESTS_LIST_NAME, SERVICE_CATALOG_CATEGORIES_LIST_NAME, SERVICE_CATALOG_ITEMS_LIST_NAME, SLA_DEFINITIONS_LIST_NAME, TICKETS_LIST_NAME } from '../provisioning/ListDefinitions';
export type SeedRecord = Record<string, string | number | boolean | null>;
export const SeedData: Record<string, SeedRecord[]> = {
    [TICKETS_LIST_NAME]: tickets as SeedRecord[],
    [ASSIGNMENT_GROUPS_LIST_NAME]: assignmentGroups as SeedRecord[],
    [SLA_DEFINITIONS_LIST_NAME]: slaDefinitions as SeedRecord[],
    [CONFIGURATION_ITEMS_LIST_NAME]: configurationItems as SeedRecord[],
    [INCIDENT_TEMPLATES_LIST_NAME]: incidentTemplates as SeedRecord[],
    [SERVICE_CATALOG_CATEGORIES_LIST_NAME]: serviceCatalogCategories as SeedRecord[],
    [SERVICE_CATALOG_ITEMS_LIST_NAME]: serviceCatalogItems as SeedRecord[],
    [KNOWLEDGE_BASE_LIST_NAME]: kbArticles as SeedRecord[],
    [KB_CATEGORIES_LIST_NAME]: kbCategories as SeedRecord[],
    [PROBLEMS_LIST_NAME]: problems as SeedRecord[],
    [CHANGE_REQUESTS_LIST_NAME]: changeRequests as SeedRecord[],
    [ASSETS_LIST_NAME]: assets as SeedRecord[],
    [ASSET_HISTORY_LIST_NAME]: assetHistory as SeedRecord[],
    [PIR_LIST_NAME]: postIncidentReviews as SeedRecord[],
    [MIM_COMMS_LIST_NAME]: majorIncidentCommunications as SeedRecord[]
};
