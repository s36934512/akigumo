import { capability as ontologyDeleteCapability } from "#app/modules/ontology/ontology-delete/index.js";
import { capability as ontologyEditorCapability } from "#app/modules/ontology/ontology-editor/index.js";
import { capability as ontologyPairCapability } from "#app/modules/ontology/ontology-pair/index.js";
import { capability as ontologyQueryCapability } from "#app/modules/ontology/ontology-query/index.js";
import { capability as ontologyRegistryCapability } from "#app/modules/ontology/ontology-registry/index.js";
import { capability as ontologyRelationshipCapability } from "#app/modules/ontology/ontology-relationship/index.js";
import { capability as ontologyResolverCapability } from "#app/modules/ontology/ontology-resolver/index.js";
import { capability as equivalenceCapability } from "./ontology-equivalence/index.js";

export const capabilityList = [
    equivalenceCapability,
    ontologyDeleteCapability,
    ontologyEditorCapability,
    ontologyPairCapability,
    ontologyQueryCapability,
    ontologyRegistryCapability,
    ontologyRelationshipCapability,
    ontologyResolverCapability,
];
