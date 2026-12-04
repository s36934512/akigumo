from bisect import bisect_left


def longest_increasing_subsequence_indices(
    sequence: list[int],
) -> set[int]:
    tails: list[int] = []
    tail_indices: list[int] = []
    previous = [-1] * len(sequence)

    for index, value in enumerate(sequence):
        position = bisect_left(tails, value)

        if position > 0:
            previous[index] = tail_indices[position - 1]

        if position == len(tails):
            tails.append(value)
            tail_indices.append(index)
        else:
            tails[position] = value
            tail_indices[position] = index

    keep_indices: set[int] = set()
    current = tail_indices[-1] if tail_indices else -1

    while current != -1:
        keep_indices.add(current)
        current = previous[current]

    return keep_indices
