import { capability as conceptCreateCapability } from "./concept-create/index.js";
import { capability as ontologyDeleteCapability } from "./ontology-delete/index.js";
import { capability as ontologyEditorCapability } from "./ontology-editor/index.js";
import { capability as equivalenceCapability } from "./ontology-equivalence/index.js";
import { capability as ontologyPairCapability } from "./ontology-pair/index.js";
import { capability as ontologyQueryCapability } from "./ontology-query/index.js";
import { capability as ontologyRelationshipCapability } from "./ontology-relationship/index.js";
import { capability as ontologyResolverCapability } from "./ontology-resolver/index.js";

export const capabilityList = [
    conceptCreateCapability,
    ontologyDeleteCapability,
    ontologyEditorCapability,
    equivalenceCapability,
    ontologyPairCapability,
    ontologyQueryCapability,
    ontologyRelationshipCapability,
    ontologyResolverCapability,
];
