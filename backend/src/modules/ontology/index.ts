import { capability as ontologyDeleteCapability } from "#app/modules/ontology/ontology-delete/index.js";
import { capability as ontologyEditorCapability } from "#app/modules/ontology/ontology-editor/index.js";
import { capability as ontologyPairCapability } from "#app/modules/ontology/ontology-pair/index.js";
import { capability as ontologyRegistryCapability } from "#app/modules/ontology/ontology-registry/index.js";
import { capability as ontologyRelationshipCapability } from "#app/modules/ontology/ontology-relationship/index.js";
import { capability as ontologyResolverCapability } from "#app/modules/ontology/ontology-resolver/index.js";

export const capabilityList = [
    ontologyDeleteCapability,
    ontologyEditorCapability,
    ontologyPairCapability,
    ontologyRegistryCapability,
    ontologyRelationshipCapability,
    ontologyResolverCapability,
];
