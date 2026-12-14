from typing import LiteralString


def merge_file(var_name: LiteralString = "data") -> LiteralString:
    return f"""
    MERGE (f:File {{id: {var_name}.fileId}})
    ON CREATE SET f.createdAt = datetime()
    ON MATCH SET f.updatedAt = datetime()
    SET f += {var_name}.fileProps
    """


def merge_file_container(var_name: LiteralString = "data") -> LiteralString:
    return f"""
    MERGE (af:Archive:FileContainer {{id: {var_name}.archiveId}})
    ON CREATE SET af.createdAt = datetime()
    ON MATCH SET af.updatedAt = datetime()
    SET af += {var_name}.archiveProps
    SET af._collectionRevision = coalesce(af._collectionRevision, 1),
        af.sourceCreatedAt = datetime(af.sourceCreatedAt),
        af.sourceUpdatedAt = datetime(af.sourceUpdatedAt)
    """


def merge_work(var_name: LiteralString = "data") -> LiteralString:
    return f"""
    MERGE (aw:Archive:Work {{id: {var_name}.archiveId}})
    ON CREATE SET aw.createdAt = datetime()
    ON MATCH SET aw.updatedAt = datetime()
    SET aw += {var_name}.archiveProps
    SET aw._collectionRevision = coalesce(aw._collectionRevision, 1),
        aw.sourceCreatedAt = datetime(aw.sourceCreatedAt),
        aw.sourceUpdatedAt = datetime(aw.sourceUpdatedAt)
    """


def merge_series(var_name: LiteralString = "data") -> LiteralString:
    return f"""
    MERGE (aw:Archive:Series {{id: {var_name}.archiveId}})
    ON CREATE SET aw.createdAt = datetime()
    ON MATCH SET aw.updatedAt = datetime()
    SET aw += {var_name}.archiveProps
    SET aw._collectionRevision = coalesce(aw._collectionRevision, 1),
        aw.sourceCreatedAt = datetime(aw.sourceCreatedAt),
        aw.sourceUpdatedAt = datetime(aw.sourceUpdatedAt)
    """


def merge_collection(var_name: LiteralString = "data") -> LiteralString:
    return f"""
    MERGE (aw:Archive:Collection {{id: {var_name}.archiveId}})
    ON CREATE SET aw.createdAt = datetime()
    ON MATCH SET aw.updatedAt = datetime()
    SET aw += {var_name}.archiveProps
    SET aw._collectionRevision = coalesce(aw._collectionRevision, 1),
        aw.sourceCreatedAt = datetime(aw.sourceCreatedAt),
        aw.sourceUpdatedAt = datetime(aw.sourceUpdatedAt)
    """


def merge_concept(var_name: LiteralString = "data") -> LiteralString:
    return f"""
    MERGE (c:Concept {{id: {var_name}.conceptId}})
    ON CREATE SET c.createdAt = datetime()
    ON MATCH SET c.updatedAt = datetime()
    SET c += {var_name}.conceptProps
    """


def merge_user(var_name: LiteralString = "data") -> LiteralString:
    return f"""
    MERGE (u:User {{id: {var_name}.userId}})
    ON CREATE SET u.createdAt = datetime()
    ON MATCH SET u.updatedAt = datetime()
    SET u += {var_name}.userProps
    """
